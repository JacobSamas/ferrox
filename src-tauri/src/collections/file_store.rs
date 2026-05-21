use crate::db::models::{Collection, Request};
use crate::error::AppError;
use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Debug, Serialize)]
struct CollectionFile<'a> {
    schema_version: u16,
    collection: &'a Collection,
    requests: &'a [Request],
}

pub async fn write_collection(
    collections_dir: &Path,
    collection: &Collection,
    requests: &[Request],
) -> Result<(), AppError> {
    tokio::fs::create_dir_all(collections_dir).await?;
    remove_existing_collection_files(collections_dir, &collection.id).await?;

    let file = CollectionFile {
        schema_version: 1,
        collection,
        requests,
    };
    let body = serde_json::to_string_pretty(&file)?;
    tokio::fs::write(collection_file_path(collections_dir, collection), body).await?;
    Ok(())
}

pub async fn delete_collection_file(
    collections_dir: &Path,
    collection_id: &str,
) -> Result<(), AppError> {
    if !tokio::fs::try_exists(collections_dir).await? {
        return Ok(());
    }
    remove_existing_collection_files(collections_dir, collection_id).await
}

async fn remove_existing_collection_files(
    collections_dir: &Path,
    collection_id: &str,
) -> Result<(), AppError> {
    if !tokio::fs::try_exists(collections_dir).await? {
        return Ok(());
    }

    let suffix = format!("-{collection_id}.ferrox.json");
    let mut entries = tokio::fs::read_dir(collections_dir).await?;
    while let Some(entry) = entries.next_entry().await? {
        let path = entry.path();
        if path
            .file_name()
            .and_then(|name| name.to_str())
            .is_some_and(|name| name.ends_with(&suffix))
        {
            tokio::fs::remove_file(path).await?;
        }
    }
    Ok(())
}

fn collection_file_path(collections_dir: &Path, collection: &Collection) -> PathBuf {
    collections_dir.join(format!(
        "{}-{}.ferrox.json",
        slugify(&collection.name),
        collection.id
    ))
}

fn slugify(value: &str) -> String {
    let mut slug = String::new();
    let mut last_was_dash = false;

    for character in value.chars().flat_map(char::to_lowercase) {
        if character.is_ascii_alphanumeric() {
            slug.push(character);
            last_was_dash = false;
        } else if !last_was_dash {
            slug.push('-');
            last_was_dash = true;
        }
    }

    let trimmed = slug.trim_matches('-').to_owned();
    if trimmed.is_empty() {
        "collection".to_owned()
    } else {
        trimmed
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::models::{AuthType, BodyType, HttpMethod};

    #[tokio::test]
    async fn writes_and_deletes_collection_file() {
        let dir = std::env::temp_dir().join(format!("ferrox-file-store-{}", uuid::Uuid::new_v4()));
        let collection = Collection {
            id: "collection-id".to_owned(),
            name: "Billing API".to_owned(),
            description: None,
            parent_id: None,
            sort_order: 0,
            created_at: 1,
            updated_at: 1,
        };
        let request = Request {
            id: "request-id".to_owned(),
            collection_id: collection.id.clone(),
            name: "List invoices".to_owned(),
            method: HttpMethod::Get,
            url: "https://api.example.com/invoices".to_owned(),
            headers: Vec::new(),
            body_type: BodyType::None,
            body: None,
            auth_type: AuthType::None,
            auth_config: serde_json::json!({}),
            sort_order: 0,
            created_at: 1,
            updated_at: 1,
        };

        write_collection(&dir, &collection, &[request])
            .await
            .unwrap();

        let path = dir.join("billing-api-collection-id.ferrox.json");
        let body = tokio::fs::read_to_string(&path).await.unwrap();
        assert!(body.contains("\"schema_version\": 1"));
        assert!(body.contains("\"List invoices\""));

        delete_collection_file(&dir, &collection.id).await.unwrap();
        assert!(!tokio::fs::try_exists(path).await.unwrap());
        tokio::fs::remove_dir_all(dir).await.unwrap();
    }
}
