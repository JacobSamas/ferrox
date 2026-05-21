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
    let sort_order = next_collection_sort_order(db, parent_id.as_deref()).await?;
    let collection = Collection {
        id: Uuid::new_v4().to_string(),
        name: name.trim().to_owned(),
        description: None,
        parent_id,
        sort_order,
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

pub async fn move_collection(
    db: &Db,
    id: String,
    direction: String,
) -> Result<Vec<Collection>, AppError> {
    let collections = repository::list_collections(db.pool()).await?;
    let current = collections
        .iter()
        .find(|collection| collection.id == id)
        .ok_or_else(|| AppError::NotFound(format!("collection {id}")))?;
    let mut siblings = sibling_collections(&collections, current.parent_id.as_deref());
    let current_index = siblings
        .iter()
        .position(|collection| collection.id == id)
        .ok_or_else(|| AppError::NotFound(format!("collection {id}")))?;
    let target_index = match direction.as_str() {
        "up" if current_index > 0 => current_index - 1,
        "down" if current_index + 1 < siblings.len() => current_index + 1,
        "up" | "down" => return Ok(collections),
        _ => {
            return Err(AppError::Validation(
                "collection move direction must be up or down".to_owned(),
            ))
        }
    };

    let moved = siblings.remove(current_index);
    siblings.insert(target_index, moved);
    for (index, collection) in siblings.iter().enumerate() {
        repository::update_collection_sort_order(
            db.pool(),
            &collection.id,
            index as i64,
            now_seconds(),
        )
        .await?;
        sync_collection_file(db, &collection.id).await?;
    }

    repository::list_collections(db.pool()).await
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

async fn next_collection_sort_order(db: &Db, parent_id: Option<&str>) -> Result<i64, AppError> {
    let collections = repository::list_collections(db.pool()).await?;
    Ok(sibling_collections(&collections, parent_id)
        .last()
        .map(|collection| collection.sort_order + 1)
        .unwrap_or(0))
}

fn sibling_collections(collections: &[Collection], parent_id: Option<&str>) -> Vec<Collection> {
    let mut siblings = collections
        .iter()
        .filter(|collection| collection.parent_id.as_deref() == parent_id)
        .cloned()
        .collect::<Vec<_>>();
    siblings.sort_by(compare_collections);
    siblings
}

fn compare_collections(first: &Collection, second: &Collection) -> std::cmp::Ordering {
    first
        .sort_order
        .cmp(&second.sort_order)
        .then_with(|| first.name.cmp(&second.name))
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

    #[test]
    fn sorts_sibling_collections_by_order_then_name() {
        let collections = vec![
            collection_with_order("beta", None, 2),
            collection_with_order("alpha", None, 2),
            collection_with_order("first", None, 1),
            collection_with_order("child", Some("first"), 0),
        ];

        let siblings = sibling_collections(&collections, None);

        assert_eq!(
            siblings
                .into_iter()
                .map(|collection| collection.id)
                .collect::<Vec<_>>(),
            vec!["first".to_owned(), "alpha".to_owned(), "beta".to_owned()]
        );
    }

    fn collection(id: &str, parent_id: Option<&str>) -> Collection {
        collection_with_order(id, parent_id, 0)
    }

    fn collection_with_order(id: &str, parent_id: Option<&str>, sort_order: i64) -> Collection {
        Collection {
            id: id.to_owned(),
            name: id.to_owned(),
            description: None,
            parent_id: parent_id.map(ToOwned::to_owned),
            sort_order,
            created_at: 0,
            updated_at: 0,
        }
    }
}
