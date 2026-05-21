mod collections;
mod commands;
mod db;
mod environments;
mod error;
mod history;
mod http;

use db::Db;
use http::client::build_http_client;
use tauri::Manager;

pub fn run() {
    if let Err(error) = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::block_on(async move {
                let db = Db::init(&handle).await?;
                let http_client = build_http_client()?;
                handle.manage(db);
                handle.manage(http_client);
                anyhow::Ok(())
            })?;
            Ok(())
        })
        .invoke_handler(commands::handler())
        .run(tauri::generate_context!())
    {
        eprintln!("failed to run Ferrox: {error}");
    }
}
