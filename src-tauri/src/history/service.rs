use crate::db::{
    models::{FeroxRequest, FeroxResponse, HistoryEntry, HttpMethod},
    Db,
};
use crate::error::AppError;
use crate::history::repository;
use uuid::Uuid;

pub async fn record_execution(
    db: &Db,
    request_id: Option<&str>,
    request: &FeroxRequest,
    response: Option<&FeroxResponse>,
) -> Result<(), AppError> {
    let entry = HistoryEntry {
        id: Uuid::new_v4().to_string(),
        request_id: request_id.map(ToOwned::to_owned),
        method: method_to_string(&request.method).to_owned(),
        url: request.url.clone(),
        status: response.map(|value| i64::from(value.status)),
        duration_ms: response.map(|value| value.duration_ms as i64),
        request_snapshot: serde_json::to_value(request)?,
        response_snapshot: response.map(serde_json::to_value).transpose()?,
        executed_at: now_seconds(),
    };
    repository::insert_history(db.pool(), &entry).await
}

pub async fn get_history(db: &Db, limit: Option<i64>) -> Result<Vec<HistoryEntry>, AppError> {
    repository::list_history(db.pool(), limit.unwrap_or(100).clamp(1, 500)).await
}

pub async fn clear_history(db: &Db) -> Result<(), AppError> {
    repository::clear_history(db.pool()).await
}

pub async fn delete_history_entry(db: &Db, id: &str) -> Result<(), AppError> {
    repository::delete_history_entry(db.pool(), id).await
}

pub async fn prune_history(db: &Db, retention_days: i64) -> Result<(), AppError> {
    if retention_days <= 0 {
        return Ok(());
    }
    let cutoff = now_seconds() - retention_days.clamp(1, 3650) * 24 * 60 * 60;
    repository::delete_history_before(db.pool(), cutoff).await
}

fn method_to_string(value: &HttpMethod) -> &'static str {
    match value {
        HttpMethod::Get => "GET",
        HttpMethod::Post => "POST",
        HttpMethod::Put => "PUT",
        HttpMethod::Patch => "PATCH",
        HttpMethod::Delete => "DELETE",
        HttpMethod::Head => "HEAD",
        HttpMethod::Options => "OPTIONS",
    }
}

fn now_seconds() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}
