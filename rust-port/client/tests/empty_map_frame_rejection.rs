use civ_client::{
    ClientError, MapDetailQuality, RenderClient, RenderFramePayload, RenderMapPayload, RenderSource,
    RenderUiParams,
};
use civ_view_model::MapViewDto;

#[derive(Debug, PartialEq, Eq)]
struct FrameRejected;

struct RejectingFrameSource {
    map: MapViewDto,
    frame_requests: usize,
}

impl RenderSource for RejectingFrameSource {
    type Error = FrameRejected;

    fn render_map(&mut self) -> Result<RenderMapPayload, Self::Error> {
        Ok(RenderMapPayload(self.map.clone()))
    }

    fn render_frame(
        &mut self,
        _seat: Option<u64>,
        _ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, Self::Error> {
        self.frame_requests += 1;
        Err(FrameRejected)
    }
}

#[test]
fn empty_map_is_kept_when_source_rejects_first_frame() {
    let map = MapViewDto {
        width: 0,
        height: 1,
        seed: 42.0,
        hexes: Vec::new(),
        rivers: Vec::new(),
        river_render_paths: Vec::new(),
    };
    let source = RejectingFrameSource {
        map: map.clone(),
        frame_requests: 0,
    };
    let mut client = RenderClient::new(source, MapDetailQuality::High);

    client.on_session_created().expect("valid empty map");
    assert_eq!(client.map().map(|map| map.map()), Some(&map));
    assert_eq!(client.source().frame_requests, 0);

    assert_eq!(
        client.on_state_changed(),
        Err(ClientError::Source(FrameRejected))
    );
    assert_eq!(client.source().frame_requests, 1);
    assert_eq!(client.map().map(|map| map.map()), Some(&map));
    assert!(client.last_frame().is_none());
}
