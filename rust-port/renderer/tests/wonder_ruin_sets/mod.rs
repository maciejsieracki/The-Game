//! The wonders of the scenes `wonder_ruins`, `wonder_ruins_b` and
//! `wonder_ruins_c` (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230), shared by the
//! scenes (`tests/gpu_web_compare/ruins.rs`) and the data test
//! (`tests/wonders_web_parity.rs`), which checks that every wonder model has
//! its ruin in exactly one of them.

#![allow(dead_code)]

/// Owner id → `ikonaId` of its civilisation (`civs.json`). Colours that the
/// ruin grey (`wonderModels.ts:17-26`) changes a lot, so that the owner banner
/// of a ruin differs clearly from the banner of a standing wonder.
pub const OWNER_CIVS: [&str; 8] = [
    "zulusi",
    "inkowie",
    "chinczycy",
    "egipt",
    "grecy",
    "slowianie",
    "harappa",
    "fenicjanie",
];

/// `(wonderId, owner id)` per scene, back row (four) then front row. Models
/// whose own colours hardly change in ruin (`hamonga`, `wielka_stela`,
/// `dur_sharrukin`, `yerkapi`, `posag_peruna`) get the strongest colours.
pub const RUIN_SETS: [(&str, &[(&str, u64)]); 3] = [
    (
        "wonder_ruins",
        &[
            ("piramidy", 3),
            ("wielka_stela", 0),
            ("wiszace_ogrody", 4),
            ("wyrocznia", 5),
            ("roquepertuse", 6),
            ("stupa_sanchi", 7),
            ("petra", 1),
        ],
    ),
    (
        "wonder_ruins_b",
        &[
            ("hamonga", 0),
            ("kolos", 2),
            ("osada_aschaffenburg", 4),
            ("ziggurat", 3),
            ("mundo_perdido", 5),
            ("terakotowa_armia", 7),
        ],
    ),
    (
        "wonder_ruins_c",
        &[
            ("koloseum", 6),
            ("dur_sharrukin", 0),
            ("brama_narodow", 4),
            ("palac_weiyang", 2),
            ("yerkapi", 1),
            ("posag_peruna", 2),
        ],
    ),
];
