use serde::{Deserialize, Serialize};

#[allow(dead_code)]
#[derive(Debug, Serialize, Deserialize)]
struct NexusModsFile {
    #[serde(rename = "URI")]
    uri: Option<Vec<String>>,
}

#[derive(Debug, Serialize, Deserialize)]
struct DownloadLink {
    #[serde(rename = "URI")]
    uri: String,
    name: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CollectionInfo {
    pub name: String,
    pub summary: String,
    pub author: String,
    pub total_downloads: u64,
    pub revision_number: u32,
    pub mod_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CollectionMod {
    pub mod_id: u64,
    pub file_id: u64,
    pub name: String,
    pub version: String,
    pub is_optional: bool,
    /// The installed record this file replaces, when the run is an update
    #[serde(default)]
    pub update_of: Option<String>,
}

/// Get download URL for a mod file from NexusMods API
///
/// # Arguments
/// * `game_domain` - Game identifier (e.g., "cyberpunk2077")
/// * `mod_id` - The mod ID on NexusMods
/// * `file_id` - The specific file ID to download
/// * `api_key` - User's NexusMods API key
///
/// # Returns
/// * `Ok(String)` - The download URL
/// * `Err(String)` - Error message if API call fails
pub async fn get_download_url(
    game_domain: &str,
    mod_id: &str,
    file_id: &str,
    api_key: &str,
) -> Result<String, String> {
    if api_key.is_empty() {
        return Err(
            "NexusMods API key is not configured. Please add your API key in Settings.".to_string(),
        );
    }

    // NexusMods API endpoint for getting download links
    let url = format!(
        "https://api.nexusmods.com/v1/games/{}/mods/{}/files/{}/download_link.json",
        game_domain, mod_id, file_id
    );

    let client = reqwest::Client::new();
    let response = client
        .get(&url)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/1.1.0")
        .send()
        .await
        .map_err(|e| format!("Failed to connect to NexusMods API: {}", e))?;

    let status = response.status();

    if status == reqwest::StatusCode::UNAUTHORIZED {
        return Err(
            "Invalid API key. Please check your NexusMods API key in Settings.".to_string(),
        );
    }

    if status == reqwest::StatusCode::NOT_FOUND {
        return Err(format!("Mod file not found (Mod ID: {}, File ID: {}). The file may have been removed or the IDs are incorrect.", mod_id, file_id));
    }

    if !status.is_success() {
        let error_text = response
            .text()
            .await
            .unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("NexusMods API error ({}): {}", status, error_text));
    }

    // Parse response - it returns an array of download links
    let download_links: Vec<DownloadLink> = response
        .json()
        .await
        .map_err(|e| format!("Failed to parse NexusMods API response: {}", e))?;

    // Get the first download link (usually CDN link)
    if let Some(link) = download_links.first() {
        Ok(link.uri.clone())
    } else {
        Err(
            "No download links available. You may need a Premium account for this file."
                .to_string(),
        )
    }
}

/// Validate NexusMods API key by making a test request
///
/// # Arguments
/// * `api_key` - User's NexusMods API key
///
/// # Returns
/// * `Ok(bool)` - true if API key is valid
/// * `Err(String)` - Error message if validation fails
#[allow(dead_code)]
pub async fn validate_api_key(api_key: &str) -> Result<bool, String> {
    if api_key.is_empty() {
        return Err("API key is empty".to_string());
    }

    // Use the validate endpoint
    let url = "https://api.nexusmods.com/v1/users/validate.json";

    let client = reqwest::Client::new();
    let response = client
        .get(url)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/1.1.0")
        .send()
        .await
        .map_err(|e| format!("Failed to connect to NexusMods API: {}", e))?;

    Ok(response.status().is_success())
}

/// Whether the key's account is Premium, which Nexus needs for a download link without the browser
pub async fn is_premium(api_key: &str) -> Result<bool, String> {
    if api_key.is_empty() {
        return Err("API key is empty".to_string());
    }
    let response = reqwest::Client::new()
        .get("https://api.nexusmods.com/v1/users/validate.json")
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/1.1.0")
        .send()
        .await
        .map_err(|e| format!("Failed to connect to NexusMods API: {}", e))?;
    if !response.status().is_success() {
        return Err(format!("NexusMods API error ({})", response.status()));
    }
    let account: serde_json::Value = response
        .json()
        .await
        .map_err(|e| format!("Failed to parse NexusMods API response: {}", e))?;
    Ok(account["is_premium"].as_bool().unwrap_or(false))
}

/// Get mod info from NexusMods API
///
/// # Arguments
/// * `game_domain` - Game identifier (e.g., "cyberpunk2077")
/// * `mod_id` - The mod ID on NexusMods
/// * `api_key` - User's NexusMods API key
///
/// # Returns
/// * `Ok((String, String))` - Tuple of (mod_name, mod_version)
/// * `Err(String)` - Error message if API call fails
pub async fn get_mod_info(
    game_domain: &str,
    mod_id: &str,
    api_key: &str,
) -> Result<(String, String, String), String> {
    if api_key.is_empty() {
        return Ok((
            format!("Mod_{}", mod_id),
            "Unknown".to_string(),
            "Unknown".to_string(),
        ));
    }

    let url = format!(
        "https://api.nexusmods.com/v1/games/{}/mods/{}.json",
        game_domain, mod_id
    );

    let client = reqwest::Client::new();
    let response = client
        .get(&url)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/1.1.0")
        .send()
        .await
        .map_err(|e| format!("Failed to get mod info: {}", e))?;

    if !response.status().is_success() {
        return Ok((
            format!("Mod_{}", mod_id),
            "Unknown".to_string(),
            "Unknown".to_string(),
        ));
    }

    #[derive(Deserialize)]
    struct ModInfo {
        name: String,
        version: String,
        author: String,
    }

    let mod_info: ModInfo = response
        .json()
        .await
        .map_err(|e| format!("Failed to parse mod info: {}", e))?;

    Ok((mod_info.name, mod_info.version, mod_info.author))
}

#[allow(dead_code)]
/// Fetch the latest file version for a mod (MAIN category) from Nexus API
pub async fn get_latest_file_version(
    game_domain: &str,
    mod_id: &str,
    api_key: &str,
) -> Result<Option<String>, String> {
    if api_key.is_empty() {
        return Ok(None);
    }

    let url = format!(
        "https://api.nexusmods.com/v1/games/{}/mods/{}/files.json",
        game_domain, mod_id
    );

    let client = reqwest::Client::new();
    let response = client
        .get(&url)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/2.0")
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;

    if !response.status().is_success() {
        return Ok(None);
    }

    #[derive(Deserialize)]
    struct NexusFile {
        version: Option<String>,
        category_name: Option<String>,
        file_id: u64,
        #[allow(dead_code)]
        name: Option<String>,
    }
    #[derive(Deserialize)]
    struct NexusFilesResponse {
        files: Vec<NexusFile>,
    }

    let r: NexusFilesResponse = response
        .json()
        .await
        .map_err(|_| "Failed to parse files response".to_string())?;

    // Find the latest MAIN file by highest semantic version, fallback to highest file_id
    let latest = r.files.iter()
        .filter(|f| f.category_name.as_deref() == Some("MAIN"))
        .max_by(|a, b| {
            let va = parse_version(a.version.as_deref().unwrap_or("0"));
            let vb = parse_version(b.version.as_deref().unwrap_or("0"));
            va.cmp(&vb).then(a.file_id.cmp(&b.file_id))
        });

    Ok(latest.and_then(|f| f.version.clone()))
}

/// Per-file info returned by get_file_names: (display_name, version, description)
pub type FileInfo = (String, Option<String>, Option<String>);

/// Fetch file info for all files of a mod. Returns map of file_id -> FileInfo.
pub async fn get_file_names(
    game_domain: &str,
    mod_id: &str,
    api_key: &str,
) -> Result<std::collections::HashMap<String, FileInfo>, String> {
    if api_key.is_empty() {
        return Ok(std::collections::HashMap::new());
    }

    let url = format!(
        "https://api.nexusmods.com/v1/games/{}/mods/{}/files.json",
        game_domain, mod_id
    );

    let client = reqwest::Client::new();
    let response = client
        .get(&url)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/2.0")
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;

    if !response.status().is_success() {
        return Ok(std::collections::HashMap::new());
    }

    #[derive(Deserialize)]
    struct NexusFile {
        file_id: u64,
        name: Option<String>,
        version: Option<String>,
        description: Option<String>,
    }
    #[derive(Deserialize)]
    struct NexusFilesResponse {
        files: Vec<NexusFile>,
    }

    let r: NexusFilesResponse = response
        .json()
        .await
        .map_err(|_| "Failed to parse files response".to_string())?;

    let mut map = std::collections::HashMap::new();
    for f in r.files {
        if let Some(name) = f.name {
            map.insert(f.file_id.to_string(), (name, f.version, f.description));
        }
    }
    Ok(map)
}

#[allow(dead_code)]
/// Parse version string into comparable numeric parts
fn parse_version(s: &str) -> Vec<u64> {
    s.split(|c: char| c == '.' || c == '-')
        .filter_map(|p| p.trim_start_matches('v').parse::<u64>().ok())
        .collect()
}

// Collections exist only in the v2 GraphQL API; the v1 REST paths answer 404
const GRAPHQL_URL: &str = "https://api.nexusmods.com/v2/graphql";

const REVISION_QUERY: &str = "query($slug: String!, $revision: Int!) { \
    collectionRevision(slug: $slug, revision: $revision, viewAdultContent: true) { \
        revisionNumber modCount \
        collection { name summary totalDownloads user { name } } \
        modFiles { optional file { fileId version mod { modId name } } } } }";

const LATEST_REVISION_QUERY: &str = "query($slug: String!) { \
    collection(slug: $slug, viewAdultContent: true) { \
        latestPublishedRevision { revisionNumber } } }";

#[derive(Deserialize)]
struct GraphqlError {
    message: String,
}

#[derive(Deserialize)]
struct GraphqlResponse<T> {
    data: Option<T>,
    errors: Option<Vec<GraphqlError>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RevisionData {
    collection_revision: Revision,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Revision {
    revision_number: u32,
    mod_count: u32,
    collection: CollectionMeta,
    mod_files: Vec<ModFile>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CollectionMeta {
    name: String,
    summary: Option<String>,
    total_downloads: u64,
    user: Option<Author>,
}

#[derive(Deserialize)]
struct Author {
    name: String,
}

#[derive(Deserialize)]
struct ModFile {
    optional: bool,
    // null when the file was removed from Nexus
    file: Option<FileNode>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct FileNode {
    file_id: u64,
    version: Option<String>,
    #[serde(rename = "mod")]
    parent_mod: ModNode,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ModNode {
    mod_id: u64,
    name: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LatestData {
    collection: LatestCollection,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LatestCollection {
    latest_published_revision: Option<LatestRevision>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LatestRevision {
    revision_number: u32,
}

pub struct CollectionLink {
    pub game: String,
    pub slug: String,
    pub revision: Option<u32>,
}

/// Reads `nxm://<game>/collections/<slug>[/revisions/<n>]`, any other link gives `None`
pub fn parse_collection_link(url: &str) -> Option<CollectionLink> {
    let re = regex::Regex::new(r"nxm://([^/]+)/collections/([^/?]+)(?:/revisions/(\d+))?").ok()?;
    let captures = re.captures(url)?;
    Some(CollectionLink {
        game: captures[1].to_string(),
        slug: captures[2].to_string(),
        revision: captures.get(3).and_then(|m| m.as_str().parse().ok()),
    })
}

// GraphQL reports failures in `errors` with HTTP 200, so the body is checked before `data`
fn parse_graphql<T: serde::de::DeserializeOwned>(body: &str) -> Result<T, String> {
    let response: GraphqlResponse<T> = serde_json::from_str(body)
        .map_err(|e| format!("Failed to parse NexusMods response: {}", e))?;
    if let Some(errors) = response.errors.filter(|errors| !errors.is_empty()) {
        let messages: Vec<String> = errors.into_iter().map(|e| e.message).collect();
        return Err(messages.join("; "));
    }
    response
        .data
        .ok_or_else(|| "NexusMods returned no data".to_string())
}

fn parse_revision(body: &str) -> Result<(CollectionInfo, Vec<CollectionMod>), String> {
    let revision = parse_graphql::<RevisionData>(body)?.collection_revision;
    let info = CollectionInfo {
        name: revision.collection.name,
        summary: revision.collection.summary.unwrap_or_default(),
        author: revision
            .collection
            .user
            .map_or_else(|| "Unknown".to_string(), |user| user.name),
        total_downloads: revision.collection.total_downloads,
        revision_number: revision.revision_number,
        mod_count: revision.mod_count,
    };
    let mods = revision
        .mod_files
        .into_iter()
        .filter_map(|mod_file| {
            let file = mod_file.file?;
            Some(CollectionMod {
                mod_id: file.parent_mod.mod_id,
                file_id: file.file_id,
                name: file.parent_mod.name,
                version: file.version.unwrap_or_default(),
                is_optional: mod_file.optional,
                update_of: None,
            })
        })
        .collect();
    Ok((info, mods))
}

fn parse_latest_revision(body: &str) -> Result<u32, String> {
    parse_graphql::<LatestData>(body)?
        .collection
        .latest_published_revision
        .map(|revision| revision.revision_number)
        .ok_or_else(|| "Collection has no published revision".to_string())
}

async fn post_graphql(
    query: &str,
    variables: serde_json::Value,
    api_key: &str,
) -> Result<String, String> {
    let response = reqwest::Client::new()
        .post(GRAPHQL_URL)
        .header("apikey", api_key)
        .header("User-Agent", "CrossoverModManager/1.1.0")
        .json(&serde_json::json!({ "query": query, "variables": variables }))
        .send()
        .await
        .map_err(|e| format!("Failed to reach NexusMods API: {}", e))?;

    let status = response.status();
    if status == reqwest::StatusCode::UNAUTHORIZED {
        return Err(
            "Invalid API key. Please check your NexusMods API key in Settings.".to_string(),
        );
    }
    if !status.is_success() {
        return Err(format!("HTTP {}", status));
    }
    response
        .text()
        .await
        .map_err(|e| format!("Failed to read NexusMods response: {}", e))
}

/// Fetches a collection's header and mod list in one request, `None` revision means the latest
pub async fn get_collection(
    slug: &str,
    revision: Option<u32>,
    api_key: &str,
) -> Result<(CollectionInfo, Vec<CollectionMod>), String> {
    let revision = match revision {
        Some(revision) => revision,
        None => {
            let body = post_graphql(
                LATEST_REVISION_QUERY,
                serde_json::json!({ "slug": slug }),
                api_key,
            )
            .await?;
            parse_latest_revision(&body)?
        }
    };
    let body = post_graphql(
        REVISION_QUERY,
        serde_json::json!({ "slug": slug, "revision": revision }),
        api_key,
    )
    .await?;
    parse_revision(&body)
}

#[cfg(test)]
mod tests {
    use super::*;

    // Trimmed from a real v2 response; the optional flag, the null version and the null file
    // are schema cases the live collection did not contain
    const REVISION: &str = r#"{"data":{"collectionRevision":{"revisionNumber":484,"modCount":3,
        "collection":{"name":"Welcome to Night City 2.5","summary":"No hassle, no fuss, just fun",
            "totalDownloads":1246151,"user":{"name":"z9r"}},
        "modFiles":[
            {"optional":false,"file":{"fileId":171246,"version":"1.0.0.0",
                "mod":{"modId":36600,"name":"Accidental fast travel bug fix"}}},
            {"optional":true,"file":{"fileId":121987,"version":null,
                "mod":{"modId":10038,"name":"Browser Extension"}}},
            {"optional":false,"file":null}]}}}"#;

    #[test]
    fn collection_link_carries_game_slug_and_the_revision_pinned_in_it() {
        let link = parse_collection_link("nxm://cyberpunk2077/collections/iszwwe/revisions/484")
            .expect("collection link");
        assert_eq!(link.game, "cyberpunk2077");
        assert_eq!(link.slug, "iszwwe");
        assert_eq!(link.revision, Some(484));
    }

    #[test]
    fn collection_link_without_a_revision_asks_for_the_latest() {
        let link = parse_collection_link("nxm://cyberpunk2077/collections/iszwwe").expect("link");
        assert_eq!(link.slug, "iszwwe");
        assert_eq!(link.revision, None);
    }

    #[test]
    fn query_string_does_not_leak_into_slug_or_revision() {
        let link = parse_collection_link("nxm://cyberpunk2077/collections/iszwwe/revisions/7?foo=1")
            .expect("link");
        assert_eq!(link.slug, "iszwwe");
        assert_eq!(link.revision, Some(7));
    }

    #[test]
    fn single_mod_link_is_not_a_collection_link() {
        assert!(parse_collection_link("nxm://cyberpunk2077/mods/107/files/123169?key=x").is_none());
    }

    #[test]
    fn revision_gives_the_header_the_install_log_prints() {
        let (info, _) = parse_revision(REVISION).expect("revision");
        assert_eq!(info.name, "Welcome to Night City 2.5");
        assert_eq!(info.author, "z9r");
        assert_eq!(info.mod_count, 3);
        assert_eq!(info.revision_number, 484);
    }

    #[test]
    fn revision_lists_each_mod_with_the_version_of_its_file() {
        let (_, mods) = parse_revision(REVISION).expect("revision");
        let first = &mods[0];
        assert_eq!((first.mod_id, first.file_id), (36600, 171246));
        assert_eq!(first.name, "Accidental fast travel bug fix");
        assert_eq!(first.version, "1.0.0.0");
        assert!(!first.is_optional);
    }

    #[test]
    fn optional_mod_is_flagged_and_a_missing_version_is_empty() {
        let (_, mods) = parse_revision(REVISION).expect("revision");
        assert!(mods[1].is_optional);
        assert_eq!(mods[1].version, "");
    }

    #[test]
    fn mod_whose_file_was_removed_is_left_out_but_still_counted_in_the_header() {
        let (info, mods) = parse_revision(REVISION).expect("revision");
        assert_eq!(mods.len(), 2);
        assert_eq!(info.mod_count, 3);
    }

    #[test]
    fn unknown_collection_reports_the_message_nexus_sent() {
        let body = r#"{"errors":[{"message":"Collection not found",
            "extensions":{"code":"NOT_FOUND"}}],"data":null}"#;
        let err = parse_revision(body).expect_err("must fail");
        assert!(err.contains("Collection not found"), "got: {err}");
    }

    #[test]
    fn latest_revision_number_comes_from_the_collection() {
        let body = r#"{"data":{"collection":{"latestPublishedRevision":{"revisionNumber":484}}}}"#;
        assert_eq!(parse_latest_revision(body), Ok(484));
    }

    #[test]
    fn collection_with_nothing_published_is_an_error_not_revision_zero() {
        let body = r#"{"data":{"collection":{"latestPublishedRevision":null}}}"#;
        let err = parse_latest_revision(body).expect_err("must fail");
        assert!(err.contains("no published revision"), "got: {err}");
    }
}
