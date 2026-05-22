pub mod collection;
pub mod environment;
pub mod history;
pub mod request;

pub fn handler() -> impl Fn(tauri::ipc::Invoke) -> bool {
    tauri::generate_handler![
        request::execute_request,
        collection::get_collections,
        collection::create_collection,
        collection::update_collection,
        collection::move_collection,
        collection::delete_collection,
        collection::get_requests,
        collection::save_request,
        collection::delete_request,
        environment::get_environments,
        environment::create_environment,
        environment::update_environment,
        environment::delete_environment,
        environment::set_active_environment,
        environment::upsert_env_variable,
        environment::delete_env_variable,
        history::get_history,
        history::clear_history,
        history::delete_history_entry,
        history::prune_history
    ]
}
