use crate::error::AppError;
use std::time::Duration;

pub fn build_http_client() -> Result<reqwest::Client, AppError> {
    Ok(reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .timeout(Duration::from_secs(60))
        .cookie_store(true)
        .redirect(reqwest::redirect::Policy::limited(10))
        .use_rustls_tls()
        .build()?)
}
