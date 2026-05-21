pub mod models;

use crate::error::AppError;
use sqlx::{migrate::Migrator, sqlite::SqlitePoolOptions, SqlitePool};
use std::path::{Path, PathBuf};
use tauri::{Manager, Runtime};

static MIGRATOR: Migrator = sqlx::migrate!("./src/db/migrations");

#[derive(Clone)]
pub struct Db {
    pool: SqlitePool,
    app_dir: PathBuf,
}

impl Db {
    pub async fn init<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<Self, AppError> {
        let app_dir = app
            .path()
            .app_data_dir()
            .map_err(|err| AppError::Path(err.to_string()))?;
        tokio::fs::create_dir_all(&app_dir).await?;
        let db_path = app_dir.join("ferrox.sqlite");
        let url = sqlite_url(&db_path);
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .after_connect(|connection, _meta| {
                Box::pin(async move {
                    sqlx::query("PRAGMA foreign_keys = ON")
                        .execute(connection)
                        .await?;
                    Ok(())
                })
            })
            .connect(&url)
            .await?;
        MIGRATOR.run(&pool).await?;
        Ok(Self { pool, app_dir })
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }

    pub fn collections_dir(&self) -> PathBuf {
        self.app_dir.join("collections")
    }
}

fn sqlite_url(path: &Path) -> String {
    format!("sqlite://{}?mode=rwc", path.to_string_lossy())
}
