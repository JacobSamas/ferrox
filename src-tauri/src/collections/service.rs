use crate::collections::{file_store, repository};
use crate::db::{
    models::{Collection, Request},
    Db,
};
use crate::error::AppError;
use uuid::Uuid;

pub async fn get_collections(db: &Db) -> Result<Vec<Collection>, AppError> {
    repository::list_collections(db.pool()).await
}

pub async fn create_collection(
    db: &Db,
    name: String,
    parent_id: Option<String>,
) -> Result<Collection, AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation(
            "collection name is required".to_owned(),
        ));
    }
    let now = now_seconds();
    let collection = Collection {
        id: Uuid::new_v4().to_string(),
        name: name.trim().to_owned(),
        description: None,
        parent_id,
        sort_order: 0,
        created_at: now,
        updated_at: now,
    };
    repository::insert_collection(db.pool(), &collection).await?;
    sync_collection_file(db, &collection.id).await?;
    Ok(collection)
}

pub async fn update_collection(db: &Db, id: String, name: String) -> Result<Collection, AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation(
            "collection name is required".to_owned(),
        ));
    }
    let collection =
        repository::update_collection_name(db.pool(), &id, name.trim(), now_seconds()).await?;
    sync_collection_file(db, &collection.id).await?;
    Ok(collection)
}

pub async fn delete_collection(db: &Db, id: String) -> Result<(), AppError> {
    let collections = repository::list_collections(db.pool()).await?;
    let mut ids = descendant_collection_ids(&collections, &id);
    ids.push(id);
    for collection_id in &ids {
        file_store::delete_collection_file(&db.collections_dir(), collection_id).await?;
    }
    for collection_id in ids.iter().rev() {
        repository::delete_collection(db.pool(), collection_id).await?;
    }
    Ok(())
}

pub async fn get_requests(db: &Db, collection_id: String) -> Result<Vec<Request>, AppError> {
    repository::list_requests(db.pool(), &collection_id).await
}

pub async fn save_request(db: &Db, mut request: Request) -> Result<Request, AppError> {
    let now = now_seconds();
    if request.id.trim().is_empty() {
        request.id = Uuid::new_v4().to_string();
        request.created_at = now;
    }
    request.updated_at = now;
    repository::upsert_request(db.pool(), &request).await?;
    sync_collection_file(db, &request.collection_id).await?;
    Ok(request)
}

pub async fn delete_request(db: &Db, id: String) -> Result<(), AppError> {
    let request = repository::get_request(db.pool(), &id).await?;
    repository::delete_request(db.pool(), &id).await?;
    sync_collection_file(db, &request.collection_id).await
}

async fn sync_collection_file(db: &Db, collection_id: &str) -> Result<(), AppError> {
    let collection = repository::get_collection(db.pool(), collection_id).await?;
    let requests = repository::list_requests(db.pool(), collection_id).await?;
    file_store::write_collection(&db.collections_dir(), &collection, &requests).await
}

fn now_seconds() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}

fn descendant_collection_ids(collections: &[Collection], parent_id: &str) -> Vec<String> {
    let mut descendants = Vec::new();
    for collection in collections
        .iter()
        .filter(|collection| collection.parent_id.as_deref() == Some(parent_id))
    {
        descendants.extend(descendant_collection_ids(collections, &collection.id));
        descendants.push(collection.id.clone());
    }
    descendants
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_nested_descendant_collection_ids() {
        let collections = vec![
            collection("root", None),
            collection("child", Some("root")),
            collection("grandchild", Some("child")),
            collection("sibling", None),
        ];

        assert_eq!(
            descendant_collection_ids(&collections, "root"),
            vec!["grandchild".to_owned(), "child".to_owned()]
        );
    }

    fn collection(id: &str, parent_id: Option<&str>) -> Collection {
        Collection {
            id: id.to_owned(),
            name: id.to_owned(),
            description: None,
            parent_id: parent_id.map(ToOwned::to_owned),
            sort_order: 0,
            created_at: 0,
            updated_at: 0,
        }
    }
}
