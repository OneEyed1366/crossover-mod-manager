//! Which collections the installed mods came from, and what switching one off or deleting it does
use crate::mod_manager::{notes_say_optional, ModInfo};
use crate::nexusmods_api::CollectionMod;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// A collection the user installed, one row of the registry
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CollectionState {
    pub slug: String,
    pub name: String,
    pub revision: u32,
    pub enabled: bool,
}

/// Where one record came from, kept by its id so an update in place keeps it
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Origin {
    pub collections: Vec<String>,
    /// The user had it before any collection: no collection switches it off or removes it
    #[serde(default)]
    pub standalone: bool,
    /// A collection switched it off, so switching that collection back on restores it
    #[serde(default)]
    pub ghosted_by_collection: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct CollectionBook {
    #[serde(default)]
    pub states: Vec<CollectionState>,
    #[serde(default)]
    pub origins: HashMap<String, Origin>,
}

/// A record a plan leaves alone, with the reason to show
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Kept {
    pub id: String,
    pub name: String,
    pub why: String,
}

#[derive(Debug, Default, PartialEq, Serialize)]
pub struct Reconcile {
    pub ghost: Vec<String>,
    pub unghost: Vec<String>,
    pub kept: Vec<Kept>,
}

#[derive(Debug, Default, PartialEq, Serialize)]
pub struct DeletePlan {
    pub remove: Vec<String>,
    pub kept: Vec<Kept>,
}

#[derive(Debug, Serialize)]
pub struct MemberRow {
    pub id: String,
    pub name: String,
    pub enabled: bool,
    pub yours: bool,
    /// The other collections holding it
    pub also_in: Vec<String>,
}

#[derive(Debug, Serialize)]
pub struct Summary {
    pub slug: String,
    pub name: String,
    pub revision: u32,
    pub enabled: bool,
    pub members: Vec<MemberRow>,
}

impl CollectionBook {
    fn is_enabled(&self, slug: &str) -> bool {
        self.states.iter().any(|s| s.slug == slug && s.enabled)
    }

    fn name_of(&self, slug: &str) -> String {
        self.states.iter().find(|s| s.slug == slug).map_or_else(|| slug.to_string(), |s| s.name.clone())
    }

    /// Puts a record in the collection; a record with no collection yet is `standalone` as given
    pub fn attach(&mut self, record_id: &str, collection: &CollectionState, standalone: bool) {
        match self.states.iter_mut().find(|s| s.slug == collection.slug) {
            Some(state) => {
                state.name = collection.name.clone();
                state.revision = collection.revision;
            }
            None => self.states.push(CollectionState { enabled: true, ..collection.clone() }),
        }
        let origin = self.origins.entry(record_id.to_string()).or_default();
        if origin.collections.is_empty() {
            origin.standalone = standalone;
        }
        if !origin.collections.contains(&collection.slug) {
            origin.collections.push(collection.slug.clone());
        }
    }

    pub fn set_enabled(&mut self, slug: &str, enabled: bool) {
        if let Some(state) = self.states.iter_mut().find(|s| s.slug == slug) {
            state.enabled = enabled;
        }
    }

    /// Records a collection switched off (or back on) were left in that state
    pub fn mark_ghosted(&mut self, record_id: &str, is_ghosted: bool) {
        if let Some(origin) = self.origins.get_mut(record_id) {
            origin.ghosted_by_collection = is_ghosted;
        }
    }

    /// Takes the collection out of the registry and out of every record
    /// A record left in no collection by it stays, as the user's own
    pub fn forget(&mut self, slug: &str, removed: &[String]) {
        self.states.retain(|s| s.slug != slug);
        for id in removed {
            self.origins.remove(id);
        }
        for origin in self.origins.values_mut() {
            if origin.collections.iter().any(|s| s == slug) {
                origin.collections.retain(|s| s != slug);
                origin.standalone |= origin.collections.is_empty();
            }
        }
    }
}

/// Whether anything holds the record on: the user, or a switched-on collection
fn is_held(origin: &Origin, book: &CollectionBook) -> bool {
    origin.standalone || origin.collections.iter().any(|slug| book.is_enabled(slug))
}

/// A switched-on mod outside `going` that lists the record's mod as a requirement
fn needed_by<'a>(mods: &'a [ModInfo], going: &HashSet<String>, target: &ModInfo) -> Option<&'a ModInfo> {
    let wanted = target.mod_id.as_deref()?.trim();
    mods.iter()
        .filter(|m| !m.removed && m.enabled && m.id != target.id && !going.contains(&m.id))
        .find(|m| {
            m.requirements.as_ref().is_some_and(|reqs| {
                reqs.mods.iter().any(|q| {
                    q.mod_id.as_deref().map(str::trim) == Some(wanted) && !notes_say_optional(q.notes.as_deref())
                })
            })
        })
}

/// Drops from `going` every record a mod outside it needs; one left out can hold another
fn keep_needed(mods: &[ModInfo], going: &mut HashSet<String>) -> Vec<Kept> {
    let mut kept = Vec::new();
    loop {
        let blocked: Vec<(String, String, String)> = mods
            .iter()
            .filter(|m| going.contains(&m.id))
            .filter_map(|m| needed_by(mods, going, m).map(|by| (m.id.clone(), m.name.clone(), by.name.clone())))
            .collect();
        if blocked.is_empty() {
            return kept;
        }
        for (id, name, by) in blocked {
            going.remove(&id);
            kept.push(Kept { id, name, why: format!("{} needs it", by) });
        }
    }
}

/// What to switch off and on so every collection's mods match its switch
pub fn reconcile(mods: &[ModInfo], book: &CollectionBook) -> Reconcile {
    let mut plan = Reconcile::default();
    let mut going: HashSet<String> = HashSet::new();
    for record in mods.iter().filter(|m| !m.removed) {
        let Some(origin) = book.origins.get(&record.id).filter(|o| !o.collections.is_empty()) else { continue };
        let held = is_held(origin, book);
        if !record.enabled && origin.ghosted_by_collection && held {
            plan.unghost.push(record.id.clone());
        }
        if record.enabled && !held {
            going.insert(record.id.clone());
        }
    }
    plan.kept = keep_needed(mods, &mut going);
    plan.ghost = mods.iter().filter(|m| going.contains(&m.id)).map(|m| m.id.clone()).collect();
    plan
}

/// The records deleting the collection removes: only its own, never the user's or a shared one
pub fn plan_delete(mods: &[ModInfo], book: &CollectionBook, slug: &str) -> DeletePlan {
    let members: Vec<(&ModInfo, &Origin)> = mods
        .iter()
        .filter(|m| !m.removed)
        .filter_map(|m| book.origins.get(&m.id).map(|o| (m, o)))
        .filter(|(_, o)| o.collections.iter().any(|s| s == slug))
        .collect();
    let mut going: HashSet<String> = members
        .iter()
        .filter(|(_, o)| !o.standalone && o.collections.iter().all(|s| s == slug))
        .map(|(m, _)| m.id.clone())
        .collect();
    let mut kept = keep_needed(mods, &mut going);
    for (record, origin) in &members {
        if going.contains(&record.id) || kept.iter().any(|k| k.id == record.id) {
            continue;
        }
        let why = match origin.collections.iter().find(|s| *s != slug) {
            Some(other) => format!("also in {}", book.name_of(other)),
            None => "yours".to_string(),
        };
        kept.push(Kept { id: record.id.clone(), name: record.name.clone(), why });
    }
    let remove = mods.iter().filter(|m| going.contains(&m.id)).map(|m| m.id.clone()).collect();
    DeletePlan { remove, kept }
}

/// Installed records the collection lists that no collection holds yet
pub fn unattached(mods: &[ModInfo], book: &CollectionBook, items: &[CollectionMod]) -> Vec<(String, String)> {
    let listed: HashSet<(String, String)> =
        items.iter().map(|item| (item.mod_id.to_string(), item.file_id.to_string())).collect();
    mods.iter()
        .filter(|m| !m.removed)
        .filter(|m| book.origins.get(&m.id).is_none_or(|o| o.collections.is_empty()))
        .filter(|m| match (&m.mod_id, &m.file_id) {
            (Some(mod_id), Some(file_id)) => listed.contains(&(mod_id.trim().to_string(), file_id.trim().to_string())),
            _ => false,
        })
        .map(|m| (m.id.clone(), m.name.clone()))
        .collect()
}

/// The record of a mod's file that is still in the game, not flatlined
pub fn live_record(mods: &[ModInfo], mod_id: u64, file_id: u64) -> Option<&ModInfo> {
    let (mod_id, file_id) = (mod_id.to_string(), file_id.to_string());
    mods.iter().find(|m| {
        !m.removed
            && m.mod_id.as_deref().map(str::trim) == Some(mod_id.as_str())
            && m.file_id.as_deref().map(str::trim) == Some(file_id.as_str())
    })
}

pub fn summaries(mods: &[ModInfo], book: &CollectionBook) -> Vec<Summary> {
    book.states
        .iter()
        .map(|state| {
            let members = mods
                .iter()
                .filter(|m| !m.removed)
                .filter_map(|m| book.origins.get(&m.id).map(|o| (m, o)))
                .filter(|(_, o)| o.collections.contains(&state.slug))
                .map(|(m, o)| MemberRow {
                    id: m.id.clone(),
                    name: m.name.clone(),
                    enabled: m.enabled,
                    yours: o.standalone,
                    also_in: o.collections.iter().filter(|s| **s != state.slug).map(|s| book.name_of(s)).collect(),
                })
                .collect();
            Summary { slug: state.slug.clone(), name: state.name.clone(), revision: state.revision, enabled: state.enabled, members }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn record(id: &str, mod_id: &str, enabled: bool) -> ModInfo {
        serde_json::from_value(json!({
            "id": id, "name": id, "version": "1", "mod_id": mod_id, "file_id": format!("{}0", mod_id),
            "enabled": enabled, "files": [],
        }))
        .unwrap()
    }

    fn needing(id: &str, mod_id: &str, needs: &str) -> ModInfo {
        let mut m = record(id, mod_id, true);
        m.requirements = serde_json::from_value(json!({
            "mods": [{ "mod_id": needs, "name": "x", "notes": null, "external": false, "url": null }]
        }))
        .unwrap();
        m
    }

    fn collection(slug: &str) -> CollectionState {
        CollectionState { slug: slug.into(), name: slug.to_uppercase(), revision: 1, enabled: true }
    }

    fn book_of(members: &[(&str, &[&str], bool)]) -> CollectionBook {
        let mut book = CollectionBook::default();
        for (id, slugs, standalone) in members {
            for slug in *slugs {
                book.attach(id, &collection(slug), *standalone);
            }
        }
        book
    }

    #[test]
    fn a_mod_in_two_collections_stays_on_while_the_other_one_is_on() {
        let mods = vec![record("a", "1", true), record("shared", "2", true)];
        let mut book = book_of(&[("a", &["A"], false), ("shared", &["A", "B"], false)]);
        book.set_enabled("A", false);
        assert_eq!(reconcile(&mods, &book).ghost, vec!["a".to_string()]);
        book.set_enabled("B", false);
        assert_eq!(reconcile(&mods, &book).ghost, vec!["a".to_string(), "shared".to_string()]);
    }

    #[test]
    fn a_standalone_mod_is_never_switched_off() {
        let mods = vec![record("mine", "1", true)];
        let mut book = book_of(&[("mine", &["A"], true)]);
        book.set_enabled("A", false);
        assert!(reconcile(&mods, &book).ghost.is_empty());
    }

    #[test]
    fn switching_on_restores_only_what_a_collection_switched_off() {
        let mods = vec![record("off_by_a", "1", false), record("off_by_user", "2", false)];
        let mut book = book_of(&[("off_by_a", &["A"], false), ("off_by_user", &["A"], false)]);
        book.mark_ghosted("off_by_a", true);
        assert_eq!(reconcile(&mods, &book).unghost, vec!["off_by_a".to_string()]);
    }

    #[test]
    fn a_requirement_of_a_mod_outside_stays_on() {
        let mods = vec![record("framework", "10", true), needing("outsider", "20", "10")];
        let mut book = book_of(&[("framework", &["A"], false)]);
        book.set_enabled("A", false);
        let plan = reconcile(&mods, &book);
        assert!(plan.ghost.is_empty());
        assert_eq!(plan.kept[0].why, "outsider needs it");
    }

    #[test]
    fn a_requirement_chain_inside_the_collection_goes_off_together() {
        let mods = vec![record("framework", "10", true), needing("addon", "20", "10")];
        let mut book = book_of(&[("framework", &["A"], false), ("addon", &["A"], false)]);
        book.set_enabled("A", false);
        assert_eq!(reconcile(&mods, &book).ghost.len(), 2);
    }

    #[test]
    fn deleting_removes_only_what_no_one_else_holds() {
        let mods = vec![record("own", "1", true), record("shared", "2", true), record("mine", "3", true)];
        let book = book_of(&[("own", &["A"], false), ("shared", &["A", "B"], false), ("mine", &["A"], true)]);
        let plan = plan_delete(&mods, &book, "A");
        assert_eq!(plan.remove, vec!["own".to_string()]);
        let why: Vec<&str> = plan.kept.iter().map(|k| k.why.as_str()).collect();
        assert_eq!(why, vec!["also in B", "yours"]);
    }

    #[test]
    fn deleting_keeps_a_requirement_of_a_mod_outside() {
        let mods = vec![record("framework", "10", true), needing("outsider", "20", "10")];
        let book = book_of(&[("framework", &["A"], false)]);
        assert!(plan_delete(&mods, &book, "A").remove.is_empty());
    }

    #[test]
    fn forgetting_leaves_a_kept_record_as_the_users_own() {
        let mut book = book_of(&[("kept", &["A"], false), ("gone", &["A"], false), ("shared", &["A", "B"], false)]);
        book.forget("A", &["gone".to_string()]);
        assert!(!book.origins.contains_key("gone"));
        assert!(book.origins["kept"].standalone);
        assert!(!book.origins["shared"].standalone);
        assert_eq!(book.origins["shared"].collections, vec!["B".to_string()]);
    }

    #[test]
    fn a_record_already_in_a_collection_keeps_its_ownership_when_another_takes_it() {
        let mut book = book_of(&[("a", &["A"], false)]);
        book.attach("a", &collection("B"), true);
        assert!(!book.origins["a"].standalone);
        assert_eq!(book.origins["a"].collections.len(), 2);
    }

    #[test]
    fn only_records_no_collection_holds_are_offered_for_adoption() {
        let mods = vec![record("held", "1", true), record("free", "2", true), record("other", "3", true)];
        let book = book_of(&[("held", &["A"], false)]);
        let items: Vec<CollectionMod> = [1, 2]
            .iter()
            .map(|id| CollectionMod {
                mod_id: *id,
                file_id: id * 10,
                name: "x".into(),
                version: "1".into(),
                is_optional: false,
                update_of: None,
            })
            .collect();
        assert_eq!(unattached(&mods, &book, &items), vec![("free".to_string(), "free".to_string())]);
    }

    #[test]
    fn the_summary_names_the_other_collections_of_a_shared_mod() {
        let mods = vec![record("shared", "2", true)];
        let book = book_of(&[("shared", &["A", "B"], false)]);
        let summary = summaries(&mods, &book);
        assert_eq!(summary[0].members[0].also_in, vec!["B".to_string()]);
        assert_eq!(summary[1].members[0].also_in, vec!["A".to_string()]);
    }
}
