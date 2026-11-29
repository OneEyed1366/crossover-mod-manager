//! Install order for a mod and the requirements it needs first
use crate::mod_manager::{RequirementCheck, RequirementState, Requirements};
use crate::nexus_sync::{self, ModSnapshot, NexusFile};
use crate::nexusmods_api::CollectionMod;
use std::collections::{HashMap, HashSet};

/// An edge of the graph: a Nexus mod that goes in before the one listing it
#[derive(Debug, Clone, PartialEq)]
pub struct Need {
    pub mod_id: u64,
    pub optional: bool,
}

/// What `gather` found, by Nexus mod id
#[derive(Default)]
pub struct Graph {
    pub needs: HashMap<u64, Vec<Need>>,
    /// The file to install for each mod seen, its newest MAIN one
    pub picks: HashMap<u64, CollectionMod>,
    /// What can't be installed for the user, one line each
    pub notes: Vec<String>,
}

#[derive(Debug, Default, PartialEq)]
pub struct Plan {
    /// Requirements before the mods that need them, each mod once
    pub order: Vec<u64>,
    /// Mods a cycle pointed back to, that edge is dropped
    pub cut: Vec<u64>,
}

/// Roots keep their order, what they need comes right before them
pub fn plan(roots: &[u64], needs: &HashMap<u64, Vec<Need>>, include_optional: bool) -> Plan {
    let mut walk = Walk { needs, include_optional, done: HashSet::new(), open: HashSet::new(), plan: Plan::default() };
    for &root in roots {
        walk.visit(root);
    }
    walk.plan
}

struct Walk<'a> {
    needs: &'a HashMap<u64, Vec<Need>>,
    include_optional: bool,
    done: HashSet<u64>,
    /// The path being walked: meeting a mod on it again closes a cycle
    open: HashSet<u64>,
    plan: Plan,
}

impl Walk<'_> {
    fn visit(&mut self, id: u64) {
        if self.done.contains(&id) {
            return;
        }
        if !self.open.insert(id) {
            self.plan.cut.push(id);
            return;
        }
        let needs = self.needs;
        for need in needs.get(&id).into_iter().flatten() {
            if self.include_optional || !need.optional {
                self.visit(need.mod_id);
            }
        }
        self.open.remove(&id);
        self.done.insert(id);
        self.plan.order.push(id);
    }
}

/// The newest MAIN file, since Nexus doesn't say which file a requirement means
pub fn pick_file(files: &[NexusFile]) -> Option<&NexusFile> {
    files
        .iter()
        .filter(|f| f.category.as_deref() == Some("MAIN"))
        .max_by_key(|f| (f.uploaded.unwrap_or(0), f.file_id))
}

fn pick_of(id: u64, snapshot: &ModSnapshot) -> Option<CollectionMod> {
    let file = pick_file(&snapshot.files)?;
    Some(CollectionMod {
        mod_id: id,
        file_id: file.file_id,
        name: snapshot.state.name.clone().unwrap_or_else(|| format!("Mod_{}", id)),
        version: file.version.clone().unwrap_or_else(|| snapshot.state.version.clone()),
        is_optional: false,
        update_of: None,
    })
}

/// A requirement the game won't load is an edge, anything else a note for the log
fn edge_of(check: &RequirementCheck) -> Result<Need, Option<String>> {
    match check.state {
        RequirementState::Missing | RequirementState::Flatlined => {
            let id = check.mod_id.as_deref().and_then(|raw| raw.trim().parse::<u64>().ok());
            match id {
                Some(mod_id) => Ok(Need { mod_id, optional: check.optional }),
                None => Err(Some(format!("{}: not on Nexus (DLC or another site), install it yourself", check.name))),
            }
        }
        RequirementState::Ghosted => Err(Some(format!("{}: installed but ghosted, switch it on", check.name))),
        RequirementState::Unchecked => Err(Some(format!("{}: can't be checked here", check.name))),
        RequirementState::Installed | RequirementState::OnDisk => Err(None),
    }
}

/// Reads the requirements of `roots` and of what they need, one request per level
/// `check` judges a mod's requirements against this install
pub async fn gather(
    client: &reqwest::Client,
    api_key: &str,
    roots: &[u64],
    include_optional: bool,
    check: impl Fn(&Requirements, u64) -> Vec<RequirementCheck>,
) -> Graph {
    let mut graph = Graph::default();
    let mut seen: HashSet<u64> = roots.iter().copied().collect();
    let mut frontier = roots.to_vec();
    while !frontier.is_empty() {
        let mut next = Vec::new();
        for ids in frontier.chunks(nexus_sync::BATCH_SIZE) {
            let batch = nexus_sync::fetch_batch(client, api_key, ids).await;
            for id in ids {
                if let Some(why) = batch.errors.get(id) {
                    graph.notes.push(format!("mod {}: {}", id, why));
                }
                let Some(snapshot) = batch.snapshots.get(id) else { continue };
                if let Some(pick) = pick_of(*id, snapshot) {
                    graph.picks.insert(*id, pick);
                }
                let Some(reqs) = &snapshot.state.requirements else { continue };
                for requirement in check(reqs, *id) {
                    match edge_of(&requirement) {
                        Ok(need) => {
                            let wanted = include_optional || !need.optional;
                            if wanted && seen.insert(need.mod_id) {
                                next.push(need.mod_id);
                            }
                            graph.needs.entry(*id).or_default().push(need);
                        }
                        Err(note) => graph.notes.extend(note),
                    }
                }
            }
            if let Some(stop) = batch.stop {
                graph.notes.push(format!("requirements not fully read: {}", stop.message()));
                return graph;
            }
        }
        frontier = next;
    }
    graph
}

/// What to install, requirements first
/// `wanted` go in as given (a mod can have several files), a missing requirement with its pick
pub fn order_items(wanted: Vec<CollectionMod>, graph: &Graph, include_optional: bool) -> (Vec<CollectionMod>, Vec<String>) {
    let mut roots: Vec<u64> = Vec::new();
    for item in &wanted {
        if !roots.contains(&item.mod_id) {
            roots.push(item.mod_id);
        }
    }
    let planned = plan(&roots, &graph.needs, include_optional);
    let mut notes: Vec<String> = planned.cut.iter().map(|id| format!("mod {} needs itself through a cycle, order kept as listed", id)).collect();
    let mut items = Vec::new();
    for id in planned.order {
        let own: Vec<&CollectionMod> = wanted.iter().filter(|item| item.mod_id == id).collect();
        if !own.is_empty() {
            items.extend(own.into_iter().cloned());
        } else if let Some(pick) = graph.picks.get(&id) {
            items.push(pick.clone());
        } else {
            notes.push(format!("mod {} has no main file to install", id));
        }
    }
    (items, notes)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn need(mod_id: u64, optional: bool) -> Need {
        Need { mod_id, optional }
    }

    fn item(mod_id: u64, file_id: u64) -> CollectionMod {
        CollectionMod { mod_id, file_id, name: format!("m{}", mod_id), version: "1".into(), is_optional: false, update_of: None }
    }

    fn file(file_id: u64, category: &str, uploaded: i64) -> NexusFile {
        NexusFile {
            file_id,
            name: None,
            version: None,
            description: None,
            category: Some(category.to_string()),
            uploaded: Some(uploaded),
            changelog: Vec::new(),
        }
    }

    #[test]
    fn a_requirement_goes_before_the_mod_that_needs_it() {
        let needs = HashMap::from([(1, vec![need(2, false)]), (2, vec![need(3, false)])]);
        assert_eq!(plan(&[1], &needs, false).order, vec![3, 2, 1]);
    }

    #[test]
    fn a_shared_requirement_is_listed_once_and_roots_keep_their_order() {
        let needs = HashMap::from([(1, vec![need(9, false)]), (2, vec![need(9, false)])]);
        assert_eq!(plan(&[1, 2], &needs, false).order, vec![9, 1, 2]);
    }

    #[test]
    fn an_optional_requirement_comes_only_when_asked_for() {
        let needs = HashMap::from([(1, vec![need(2, true)])]);
        assert_eq!(plan(&[1], &needs, false).order, vec![1]);
        assert_eq!(plan(&[1], &needs, true).order, vec![2, 1]);
    }

    #[test]
    fn a_cycle_is_cut_and_every_mod_still_comes_once() {
        let needs = HashMap::from([(1, vec![need(2, false)]), (2, vec![need(1, false)])]);
        let planned = plan(&[1], &needs, false);
        assert_eq!(planned.order, vec![2, 1]);
        assert_eq!(planned.cut, vec![1]);
    }

    #[test]
    fn the_newest_main_file_is_the_pick() {
        let files = [file(1, "MAIN", 100), file(2, "OPTIONAL", 900), file(3, "MAIN", 300), file(4, "OLD_VERSION", 999)];
        assert_eq!(pick_file(&files).map(|f| f.file_id), Some(3));
        assert!(pick_file(&[file(5, "OPTIONAL", 1)]).is_none());
    }

    #[test]
    fn items_keep_every_file_of_a_wanted_mod_and_add_what_is_missing() {
        let graph = Graph {
            needs: HashMap::from([(1, vec![need(7, false), need(8, false)])]),
            picks: HashMap::from([(7, item(7, 70))]),
            notes: Vec::new(),
        };
        let wanted = vec![item(1, 10), item(1, 11)];
        let (items, notes) = order_items(wanted, &graph, false);
        let ids: Vec<(u64, u64)> = items.iter().map(|i| (i.mod_id, i.file_id)).collect();
        assert_eq!(ids, vec![(7, 70), (1, 10), (1, 11)]);
        assert_eq!(notes, vec!["mod 8 has no main file to install".to_string()]);
    }
}
