#[path = "/tmp/claude-0/s/652261097068/op-rp-wt/rust-port/engine/src/bridge.rs"]
mod bridge;
use bridge::*;
use serde_json::Value;
use std::collections::BTreeMap;
use civ_client::{ClientError, MapDetailQuality, RenderClient, RenderSource, RenderUiParams, SessionRenderFrame, SessionRenderMap};
use std::sync::{Arc,Mutex};
struct Src{ e:Arc<Mutex<EngineBridge<CivEngineAdapter>>>, g:u64, n:u64}
impl Src{ fn d(&mut self,c:EngineCommand)->Result<BridgeResponse,BridgeError>{ self.n+=1; let r=BridgeRequest::new(format!("x{}",self.n),c).with_session_generation(self.g); Ok(self.e.lock().unwrap().handle(r)?.response)} }
impl RenderSource for Src{ type Error=BridgeError;
 fn render_map(&mut self)->Result<RenderMapPayload,BridgeError>{ match self.d(EngineCommand::GetRenderMap)?.result{BridgeResult::RenderMap{map}=>Ok(map),_=>panic!()} }
 fn render_frame(&mut self,seat:Option<u64>,ui:Option<RenderUiParams>)->Result<RenderFramePayload,BridgeError>{ match self.d(EngineCommand::GetRenderFrame{seat,ui})?.result{BridgeResult::RenderFrame{frame}=>Ok(frame),_=>panic!()} }
 fn render_map_for_session(&mut self,g:u64)->Result<Option<SessionRenderMap>,BridgeError>{ let m=self.render_map()?; Ok(Some(SessionRenderMap{session_generation:g,payload:m})) }
 fn render_frame_for_session(&mut self,g:u64,seat:Option<u64>,ui:Option<RenderUiParams>)->Result<Option<SessionRenderFrame>,BridgeError>{ let f=self.render_frame(seat,ui)?; Ok(Some(SessionRenderFrame{session_generation:g,payload:f})) }
}

fn len(v:&Value)->usize{ serde_json::to_string(v).unwrap().len() }

// accumulate by path (arrays collapsed to []), bytes incl. key + separator approx
fn walk(v:&Value, path:&str, acc:&mut BTreeMap<String,(usize,usize)>){
    match v{
        Value::Object(m)=>{ for(k,x) in m{ let p=format!("{path}.{k}"); let e=acc.entry(p.clone()).or_insert((0,0)); e.0+=len(x)+k.len()+4; e.1+=1; walk(x,&p,acc);} }
        Value::Array(a)=>{ let p=format!("{path}[]"); for x in a{ let e=acc.entry(p.clone()).or_insert((0,0)); e.0+=len(x)+1; e.1+=1; walk(x,&p,acc);} }
        _=>{}
    }
}
fn report(name:&str, v:&Value, depth:usize, total:usize){
    let mut acc=BTreeMap::new(); walk(v,name,&mut acc);
    let mut rows:Vec<_>=acc.into_iter().filter(|(p,_)| p.matches('.').count()+p.matches("[]").count() <= depth).collect();
    rows.sort_by(|a,b| b.1.0.cmp(&a.1.0));
    println!("## {name} total={total}");
    for (p,(b,n)) in rows.iter().take(60){ println!("{:>9} {:>6.2}% n={:<7} {}",b,*b as f64*100.0/total as f64,n,p); }
}
fn main(){
    let body=std::fs::read_to_string("create.json").unwrap();
    let w:Value=serde_json::from_str(&body).unwrap(); let req:BridgeRequest=serde_json::from_value(w["request"].clone()).unwrap();
    let mut b=EngineBridge::new(CivEngineAdapter::default());
    let t=std::time::Instant::now();
    let d=b.handle(req).unwrap();
    let gen=d.response.session_generation.unwrap();
    let cs=serde_json::to_string(&d.response).unwrap();
    std::fs::write("create-resp.json",&cs).unwrap(); println!("create_session handle {:?}, response bytes {}", t.elapsed(), cs.len());
    { // replika render_session: RenderClient (kompozycja sceny) w Rust, bez serializacji
        let eng=Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let w:Value=serde_json::from_str(&std::fs::read_to_string("create.json").unwrap()).unwrap();
        let r2:BridgeRequest=serde_json::from_value(w["request"].clone()).unwrap();
        let g2=eng.lock().unwrap().handle(r2).unwrap().response.session_generation.unwrap();
        let t=std::time::Instant::now();
        let mut c=RenderClient::new(Src{e:eng.clone(),g:g2,n:0},MapDetailQuality::High);
        c.on_session_created_for_generation(g2).map_err(|e:ClientError<BridgeError>|e.to_string()).unwrap();
        let t1=t.elapsed();
        c.on_state_changed_for_generation(g2).map_err(|e|e.to_string()).unwrap();
        println!("RenderClient: map+MapStatic {:?}, frame+scene compose (kumulatywnie) {:?}", t1, t.elapsed());
    }
    let depth:usize=std::env::args().nth(1).map(|s|s.parse().unwrap()).unwrap_or(4);
    let t=std::time::Instant::now();
    let m=b.handle(BridgeRequest::new("m",EngineCommand::GetRenderMap).with_session_generation(gen)).unwrap();
    println!("map handle {:?}",t.elapsed());
    let BridgeResult::RenderMap{map}=m.response.result else{panic!()};
    let t=std::time::Instant::now();
    let f=b.handle(BridgeRequest::new("f",EngineCommand::GetRenderFrame{seat:None,ui:None}).with_session_generation(gen)).unwrap();
    println!("frame handle {:?}",t.elapsed());
    let BridgeResult::RenderFrame{frame}=f.response.result else{panic!()};
    let t=std::time::Instant::now();
    let mv=serde_json::to_value(&map).unwrap(); let fv=serde_json::to_value(&frame).unwrap();
    let ms=serde_json::to_string(&mv).unwrap().len(); let fs=serde_json::to_string(&fv).unwrap().len();
    println!("serialize {:?}", t.elapsed());
    println!("map bytes {ms}  frame bytes {fs}  sum {}  (+envelope {{sessionGeneration,map,frame}})", ms+fs);
    std::fs::write("map.json",serde_json::to_string(&mv).unwrap()).unwrap();
    std::fs::write("frame.json",serde_json::to_string(&fv).unwrap()).unwrap();
    report("map",&mv,depth,ms); report("frame",&fv,depth,fs);
    if let Value::Array(t)=&mv["tiles"]{ println!("tiles[0]={}", serde_json::to_string(&t[0]).unwrap()); println!("tiles[5000]={}", serde_json::to_string(&t[5000]).unwrap()); }
}
