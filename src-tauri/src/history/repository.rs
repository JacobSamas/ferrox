use crate::db::models::HistoryEntry;
use crate::error::AppError;
use sqlx::{Row, SqlitePool};

pub async fn list_history(pool: &SqlitePool, limit: i64) -> Result<Vec<HistoryEntry>, AppError> {
    let rows = sqlx::query(
        "SELECT id, request_id, method, url, status, duration_ms, request_snapshot, response_snapshot, executed_at FROM history ORDER BY executed_at DESC LIMIT ?",
    )
    .bind(limit)
    .fetch_all(pool)
    .await?;

    rows.into_iter().map(row_to_history).collect()
}

pub async fn insert_history(pool: &SqlitePool, entry: &HistoryEntry) -> Result<(), AppError> {
    sqlx::query(
        "INSERT INTO history (id, request_id, method, url, status, duration_ms, request_snapshot, response_snapshot, executed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&entry.id)
    .bind(&entry.request_id)
    .bind(&entry.method)
    .bind(&entry.url)
    .bind(entry.status)
    .bind(entry.duration_ms)
    .bind(serde_json::to_string(&entry.request_snapshot)?)
    .bind(entry.response_snapshot.as_ref().map(serde_json::to_string).transpose()?)
    .bind(entry.executed_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn clear_history(pool: &SqlitePool) -> Result<(), AppError> {
    sqlx::query("DELETE FROM history").execute(pool).await?;
    Ok(())
}

pub async fn delete_history_entry(pool: &SqlitePool, id: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM history WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn delete_history_before(pool: &SqlitePool, cutoff: i64) -> Result<(), AppError> {
    sqlx::query("DELETE FROM history WHERE executed_at < ?")
        .bind(cutoff)
        .execute(pool)
        .await?;
    Ok(())
}

fn row_to_history(row: sqlx::sqlite::SqliteRow) -> Result<HistoryEntry, AppError> {
    let request_snapshot: String = row.get("request_snapshot");
    let response_snapshot: Option<String> = row.get("response_snapshot");
    Ok(HistoryEntry {
        id: row.get("id"),
        request_id: row.get("request_id"),
        method: row.get("method"),
        url: row.get("url"),
        status: row.get("status"),
        duration_ms: row.get("duration_ms"),
        request_snapshot: serde_json::from_str(&request_snapshot)?,
        response_snapshot: response_snapshot
            .as_deref()
            .map(serde_json::from_str)
            .transpose()?,
        executed_at: row.get("executed_at"),
    })
}
