//! A collection run's tally, and the links waiting behind a running install

use serde::Serialize;
use serde_json::{json, Value};
use std::collections::VecDeque;

use crate::mod_manager::ModInfo;
use crate::nexusmods_api::CollectionMod;

/// The batch id an Update all run reports under: the screen words it as updates, not a collection
pub const UPDATES_BATCH_ID: &str = "updates";

/// The skip reason of a mod that was already in the game
const ALREADY_INSTALLED: &str = "already installed";

/// The batch id of a mod installed behind its missing requirements
pub const REQUIREMENTS_BATCH_ID: &str = "requirements";

/// What `install_mod_from_nxm` returns when the user skips the mod in flight
pub const CANCELLED_BY_USER: &str = "Installation cancelled by user";

#[derive(Debug, PartialEq)]
pub enum ModOutcome {
    Installed,
    Skipped(String),
    Failed { reason: String, retryable: bool },
}

impl ModOutcome {
    /// A mod that was in the game before the run reached it
    pub fn already_here() -> Self {
        ModOutcome::Skipped(ALREADY_INSTALLED.to_string())
    }

    /// The file is in the game after the install: put there now, or already there
    pub fn leaves_it_installed(&self) -> bool {
        matches!(self, ModOutcome::Installed) || matches!(self, ModOutcome::Skipped(why) if why == ALREADY_INSTALLED)
    }

    /// One row of the batch screen's list of results
    pub fn item_event(&self, name: &str) -> Value {
        match self {
            ModOutcome::Installed => json!({ "name": name, "outcome": "installed" }),
            ModOutcome::Skipped(reason) => json!({ "name": name, "outcome": "skipped", "reason": reason }),
            ModOutcome::Failed { reason, .. } => json!({ "name": name, "outcome": "failed", "reason": reason }),
        }
    }
}

/// A missing premium account, key or file will not fix itself on a second try
fn is_retryable(reason: &str) -> bool {
    let lower = reason.to_lowercase();
    !["401", "403", "404", "premium", "invalid api key"]
        .iter()
        .any(|marker| lower.contains(marker))
}

/// Sorts an install error: the user's own skip and a mod already here are not failures
pub fn classify_error(error: &str) -> ModOutcome {
    if error.contains(CANCELLED_BY_USER) {
        return ModOutcome::Skipped("skipped by you".to_string());
    }
    if error.contains(ALREADY_INSTALLED) {
        return ModOutcome::Skipped(ALREADY_INSTALLED.to_string());
    }
    ModOutcome::Failed { reason: error.to_string(), retryable: is_retryable(error) }
}

#[derive(Debug, Clone, Serialize)]
pub struct BatchFailure {
    pub mod_id: u64,
    pub file_id: u64,
    pub name: String,
    pub version: String,
    pub reason: String,
    pub retryable: bool,
}

#[derive(Default)]
pub struct BatchTally {
    pub total: usize,
    pub index: usize,
    pub installed: usize,
    pub skipped: usize,
    pub optional: usize,
    pub stopped: bool,
    pub failures: Vec<BatchFailure>,
    /// The mods a second run may still install
    pub retry: Vec<CollectionMod>,
}

impl BatchTally {
    pub fn new(total: usize) -> Self {
        BatchTally { total, ..Default::default() }
    }

    pub fn record(&mut self, item: &CollectionMod, outcome: ModOutcome) {
        match outcome {
            ModOutcome::Installed => self.installed += 1,
            ModOutcome::Skipped(_) => self.skipped += 1,
            ModOutcome::Failed { reason, retryable } => {
                if retryable {
                    self.retry.push(item.clone());
                }
                self.failures.push(BatchFailure {
                    mod_id: item.mod_id,
                    file_id: item.file_id,
                    name: item.name.clone(),
                    version: item.version.clone(),
                    reason,
                    retryable,
                });
            }
        }
    }

    pub fn progress(&self, current: &str) -> Value {
        json!({
            "active": true,
            "index": self.index,
            "total": self.total,
            "installed": self.installed,
            "skipped": self.skipped,
            "failed": self.failures.len(),
            "current": current,
        })
    }

    pub fn summary(&self, collection_id: &str) -> Value {
        json!({
            "collection_id": collection_id,
            "installed": self.installed,
            "failed": self.failures.len(),
            "skipped": self.skipped,
            "skipped_optional": self.optional,
            "total": self.total,
            "stopped": self.stopped,
            "failures": self.failures,
            "can_retry": !self.retry.is_empty(),
        })
    }
}

/// Links that arrived while an install held the pipeline, oldest first
#[derive(Default)]
pub struct LinkQueue(VecDeque<String>);

fn link_base(url: &str) -> &str {
    url.split('?').next().unwrap_or(url)
}

impl LinkQueue {
    /// The same file clicked twice carries two different keys: one place in line
    pub fn push(&mut self, url: String) -> bool {
        if self.0.iter().any(|queued| link_base(queued) == link_base(&url)) {
            return false;
        }
        self.0.push_back(url);
        true
    }

    pub fn pop(&mut self) -> Option<String> {
        self.0.pop_front()
    }

    pub fn clear(&mut self) {
        self.0.clear();
    }

    /// Names for the screen; the link's key never leaves the backend
    pub fn labels(&self) -> Vec<String> {
        self.0.iter().map(|url| link_label(url)).collect()
    }
}

fn link_label(url: &str) -> String {
    let path = link_base(url).trim_start_matches("nxm://");
    let parts: Vec<&str> = path.split('/').collect();
    match parts.as_slice() {
        [_, "mods", mod_id, "files", file_id, ..] => format!("mod #{mod_id} · file {file_id}"),
        [_, "collections", slug, ..] => format!("collection {slug}"),
        _ => path.to_string(),
    }
}

/// The next link starts only when nothing waits on a question: it would replace it
pub fn may_start_next(queued: usize, question_open: bool) -> bool {
    queued > 0 && !question_open
}

/// The newer file of each chosen record, to fetch through the API instead of the browser
pub fn update_batch(mods: &[ModInfo], record_ids: &[String]) -> Vec<CollectionMod> {
    mods.iter()
        .filter(|record| record_ids.contains(&record.id) && !record.removed)
        .filter_map(|record| {
            let latest = record.latest_file_id.as_deref()?;
            if record.update_available != Some(true) || record.file_id.as_deref() == Some(latest) {
                return None;
            }
            Some(CollectionMod {
                mod_id: record.mod_id.as_deref()?.trim().parse().ok()?,
                file_id: latest.trim().parse().ok()?,
                name: record.name.clone(),
                version: record.latest_version.clone().unwrap_or_default(),
                is_optional: false,
                update_of: Some(record.id.clone()),
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn item(mod_id: u64) -> CollectionMod {
        CollectionMod {
            mod_id,
            file_id: mod_id * 10,
            name: format!("Mod {mod_id}"),
            version: "1.0".to_string(),
            is_optional: false,
            update_of: None,
        }
    }

    fn record(id: &str, file_id: &str, latest: Option<&str>, update_available: bool) -> ModInfo {
        serde_json::from_value(json!({
            "id": id,
            "name": format!("Mod {id}"),
            "version": "1.0",
            "mod_id": "77",
            "file_id": file_id,
            "enabled": true,
            "files": [],
            "latest_file_id": latest,
            "latest_version": "2.0",
            "update_available": update_available,
        }))
        .unwrap()
    }

    #[test]
    fn update_batch_takes_the_newer_file_of_each_chosen_record() {
        let mods = vec![record("a", "10", Some("11"), true), record("b", "20", Some("21"), true)];
        let batch = update_batch(&mods, &["a".to_string()]);
        assert_eq!(batch.len(), 1);
        assert_eq!((batch[0].mod_id, batch[0].file_id), (77, 11));
        assert_eq!(batch[0].update_of.as_deref(), Some("a"));
        assert_eq!(batch[0].version, "2.0");
    }

    #[test]
    fn update_batch_skips_a_record_with_nothing_newer() {
        let ids = ["a", "b", "c"].map(String::from);
        let mods = vec![
            record("a", "10", Some("10"), true),
            record("b", "10", None, true),
            record("c", "10", Some("11"), false),
        ];
        assert!(update_batch(&mods, &ids).is_empty());
    }

    #[test]
    fn user_skip_is_skipped_not_failed() {
        assert_eq!(
            classify_error("Installation cancelled by user"),
            ModOutcome::Skipped("skipped by you".to_string())
        );
    }

    #[test]
    fn already_installed_is_skipped() {
        let error = "Mod 'X' with the same version is already installed.";
        assert_eq!(classify_error(error), ModOutcome::Skipped("already installed".to_string()));
    }

    #[test]
    fn a_mod_passed_over_as_already_here_is_the_same_as_one_the_install_turned_away() {
        let error = "Mod 'X' with the same version is already installed.";
        assert_eq!(ModOutcome::already_here(), classify_error(error));
        assert!(ModOutcome::already_here().leaves_it_installed());
    }

    #[test]
    fn item_event_names_the_outcome_and_the_reason() {
        let event = classify_error("Download timed out").item_event("Mod 1");
        assert_eq!(event["outcome"], "failed");
        assert_eq!(event["reason"], "Download timed out");
        assert_eq!(ModOutcome::Installed.item_event("Mod 1")["outcome"], "installed");
    }

    #[test]
    fn premium_failure_is_not_retryable() {
        let outcome = classify_error("403 Forbidden: premium required");
        assert!(matches!(outcome, ModOutcome::Failed { retryable: false, .. }));
    }

    #[test]
    fn timeout_is_retryable() {
        let outcome = classify_error("Download timed out");
        assert!(matches!(outcome, ModOutcome::Failed { retryable: true, .. }));
    }

    #[test]
    fn tally_counts_each_outcome_and_keeps_retryable_mods() {
        let mut tally = BatchTally::new(4);
        tally.record(&item(1), ModOutcome::Installed);
        tally.record(&item(2), classify_error("Installation cancelled by user"));
        tally.record(&item(3), classify_error("Download timed out"));
        tally.record(&item(4), classify_error("403 premium"));
        assert_eq!((tally.installed, tally.skipped, tally.failures.len()), (1, 1, 2));
        assert_eq!(tally.retry.len(), 1);
        assert_eq!(tally.retry[0].mod_id, 3);
        assert_eq!(tally.summary("c")["can_retry"], true);
    }

    #[test]
    fn queue_keeps_order_and_ignores_the_same_file_twice() {
        let mut queue = LinkQueue::default();
        assert!(queue.push("nxm://cyberpunk2077/mods/1/files/2?key=a".to_string()));
        assert!(!queue.push("nxm://cyberpunk2077/mods/1/files/2?key=b".to_string()));
        assert!(queue.push("nxm://cyberpunk2077/mods/3/files/4?key=c".to_string()));
        assert_eq!(queue.labels(), vec!["mod #1 · file 2", "mod #3 · file 4"]);
        assert!(queue.pop().unwrap().contains("key=a"));
    }

    #[test]
    fn queue_labels_never_carry_the_key() {
        let mut queue = LinkQueue::default();
        queue.push("nxm://cyberpunk2077/collections/abc/revisions/5?key=secret".to_string());
        assert_eq!(queue.labels(), vec!["collection abc"]);
    }

    #[test]
    fn next_link_waits_for_an_open_question() {
        assert!(may_start_next(1, false));
        assert!(!may_start_next(1, true));
        assert!(!may_start_next(0, false));
    }
}
