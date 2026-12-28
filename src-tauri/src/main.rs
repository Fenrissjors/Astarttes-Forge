#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{path::PathBuf, sync::Mutex, time::Duration};
use tauri::{Manager, Emitter};
use tauri_plugin_updater::UpdaterExt;
use base64::{engine::general_purpose::STANDARD, Engine};

struct Queue(Mutex<Vec<PathBuf>>);
fn files(args: impl Iterator<Item=String>) -> Vec<PathBuf> {
    args.skip(1).map(PathBuf::from).filter(|p| {
        p.is_absolute() && matches!(p.extension().and_then(|e|e.to_str()).unwrap_or("").to_ascii_lowercase().as_str(),"rosz"|"ros")
    }).take(1).collect()
}
#[tauri::command]
fn take_roster(queue: tauri::State<'_,Queue>) -> Result<Option<serde_json::Value>,String> {
    let Some(path)=queue.0.lock().unwrap().pop() else{return Ok(None)};
    let meta=path.metadata().map_err(|e|e.to_string())?;
    if !meta.is_file() || meta.len()>32*1024*1024 {return Err("Roster too large or unavailable".into())}
    let bytes=std::fs::read(&path).map_err(|e|e.to_string())?;
    Ok(Some(serde_json::json!({"name":path.file_name().unwrap().to_string_lossy(),"data":STANDARD.encode(bytes)})))
}

#[tauri::command]
async fn beta_update(app:tauri::AppHandle, install:bool) -> Result<String,String>{
    let Some(key)=option_env!("FORGE_UPDATE_PUBKEY").filter(|k|!k.trim().is_empty()) else {
        return Ok("unconfigured".into());
    };
    let updater=app.updater_builder().pubkey(key.trim())
        .endpoints(vec!["https://github.com/Fenrissjors/Astarttes-Forge/releases/download/desktop-beta/latest.json".parse().unwrap()])
        .map_err(|e|e.to_string())?.timeout(Duration::from_secs(180))
        .build().map_err(|e|e.to_string())?;
    let Some(update)=updater.check().await.map_err(|e|e.to_string())? else{return Ok("current".into())};
    if install {
        update.download_and_install(|_,_|{},||{}).await.map_err(|e|e.to_string())?;
        app.restart();
    }
    Ok(update.version.clone())
}
fn main(){
    tauri::Builder::default()
        .manage(Queue(Mutex::new(files(std::env::args()))))
        .plugin(tauri_plugin_single_instance::init(|app,args,_|{
            app.state::<Queue>().0.lock().unwrap().extend(files(args.into_iter()));
            if let Some(window)=app.get_webview_window("main"){
                let _=window.unminimize(); let _=window.set_focus(); let _=window.emit("roster-ready",());
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![take_roster,beta_update])
        .run(tauri::generate_context!()).expect("Astartes Forge startup failed");
}
