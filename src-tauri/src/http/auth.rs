use crate::db::models::{AuthType, FeroxRequest};
use crate::error::AppError;
use reqwest::RequestBuilder;

pub fn apply_auth(builder: RequestBuilder, request: &FeroxRequest) -> Result<RequestBuilder, AppError> {
    match request.auth_type {
        AuthType::None | AuthType::OAuth2 => Ok(builder),
        AuthType::Bearer => {
            let token = string_field(&request.auth_config, "token")?;
            Ok(builder.bearer_auth(token))
        }
        AuthType::Basic => {
            let username = string_field(&request.auth_config, "username")?;
            let password = string_field(&request.auth_config, "password")?;
            Ok(builder.basic_auth(username, Some(password)))
        }
        AuthType::ApiKey => {
            let key = string_field(&request.auth_config, "key")?;
            let value = string_field(&request.auth_config, "value")?;
            Ok(builder.header(key, value))
        }
    }
}

fn string_field(config: &serde_json::Value, field: &str) -> Result<String, AppError> {
    config
        .get(field)
        .and_then(serde_json::Value::as_str)
        .map(ToOwned::to_owned)
        .ok_or_else(|| AppError::Validation(format!("missing auth field `{field}`")))
}
