# Changelog

## [0.3.0](https://github.com/nurmuhamadas/infinitescribe/compare/v0.2.1...v0.3.0) (2026-12-31)


### Features

* **fe:** add i18n foundation, Display Language switcher, and app shell localization ([#175](https://github.com/nurmuhamadas/infinitescribe/issues/175)) ([8155689](https://github.com/nurmuhamadas/infinitescribe/commit/8155689beb05d3b8261480deb28959548687b761))
* **i18n:** localize Files, Transcript review/export, and Whisper language catalog ([#177](https://github.com/nurmuhamadas/infinitescribe/issues/177)) ([27fc525](https://github.com/nurmuhamadas/infinitescribe/commit/27fc525ad87cce7f1df0cb841105b8d3bf800f55))
* **i18n:** localize Projects and Folders with backend HTTP error codes ([#180](https://github.com/nurmuhamadas/infinitescribe/issues/180)) ([c7e9ad6](https://github.com/nurmuhamadas/infinitescribe/commit/c7e9ad6c11969abe8086fb9bf51e29755bc3a824))
* **i18n:** localize Settings, Transcription Models, system warnings, and onboarding tours ([#178](https://github.com/nurmuhamadas/infinitescribe/issues/178)) ([0155965](https://github.com/nurmuhamadas/infinitescribe/commit/015596504490a7abc7426b4320c4784026e00808))
* **web:** add i18n routing, Indonesian landing page, language switcher, and SEO ([#176](https://github.com/nurmuhamadas/infinitescribe/issues/176)) ([a301aad](https://github.com/nurmuhamadas/infinitescribe/commit/a301aad99561497dc706ceba7975e0814c78ac9a))
* **web:** add Starlight Bahasa Indonesia docs and 18-route smoke test ([#179](https://github.com/nurmuhamadas/infinitescribe/issues/179)) ([1851754](https://github.com/nurmuhamadas/infinitescribe/commit/18517549fe4a0814bbcba830617c679527373692))


### Bug Fixes

* **fe:** prevent header navbar overflow on mobile viewports ([e0c3281](https://github.com/nurmuhamadas/infinitescribe/commit/e0c32814076d3086ea5dd707206bda449d943966))

## [0.2.1](https://github.com/nurmuhamadas/infinitescribe/compare/v0.2.0...v0.2.1) (2026-12-28)


### Bug Fixes

* pin Python 3.12 in uvx launch commands and docs ([6635492](https://github.com/nurmuhamadas/infinitescribe/commit/6635492180ff132f05bb9a2471ffcb808b5254f1))

## [0.2.0](https://github.com/nurmuhamadas/infinitescribe/compare/v0.1.0...v0.2.0) (2026-12-28)


### Features

* add backend liveness API ([7d24dab](https://github.com/nurmuhamadas/infinitescribe/commit/7d24dab0e2c00ef102263b0a27cfb98171fb354e))
* add edit and delete for projects ([#18](https://github.com/nurmuhamadas/infinitescribe/issues/18)) ([c356356](https://github.com/nurmuhamadas/infinitescribe/commit/c356356c3c035227dbfea4396b45acb4096a5217))
* add Export Transcript dialog and instant re-segmentation ([#59](https://github.com/nurmuhamadas/infinitescribe/issues/59)) ([29528fe](https://github.com/nurmuhamadas/infinitescribe/commit/29528fe38cca9366725c3b4264a820a7b602d5f4))
* add file detail page, HTTP Range audio streaming, and synced player ([#57](https://github.com/nurmuhamadas/infinitescribe/issues/57)) ([b47a6c2](https://github.com/nurmuhamadas/infinitescribe/commit/b47a6c23cd110138868d87fdfb61774e7dd19562))
* add frontend design SKILL ([240504e](https://github.com/nurmuhamadas/infinitescribe/commit/240504e8228f3c7072e3b9ea831ffbbaf8868c18))
* add live SSE progress stream and frontend status/Retry updates ([#54](https://github.com/nurmuhamadas/infinitescribe/issues/54)) ([31c9d2a](https://github.com/nurmuhamadas/infinitescribe/commit/31c9d2acd0bbcf0e2dec7e22e78dd6ecd863cd58))
* add per-segment click-to-seek and inline segment text editing ([#58](https://github.com/nurmuhamadas/infinitescribe/issues/58)) ([ddf8dce](https://github.com/nurmuhamadas/infinitescribe/commit/ddf8dce6a2be2b24eccd38cca1fa0c8ea7fa8113))
* add project detail, reusable not-found, and responsive folder panel ([#17](https://github.com/nurmuhamadas/infinitescribe/issues/17)) ([1d3bdfc](https://github.com/nurmuhamadas/infinitescribe/commit/1d3bdfcb6a297befe4ef32148445326a4fd78894))
* add projects model, list API, and Projects page ([89c48ac](https://github.com/nurmuhamadas/infinitescribe/commit/89c48acaa47778950b83c19d2aa6254aeec9e49f))
* add root dashboard overview with completed transcription hours ([b297185](https://github.com/nurmuhamadas/infinitescribe/commit/b297185efa52704887144812caada85325240d13))
* add search, sort, and cursor pagination for projects ([#16](https://github.com/nurmuhamadas/infinitescribe/issues/16)) ([5181ea7](https://github.com/nurmuhamadas/infinitescribe/commit/5181ea794594fe8f2317a0a8fe7023aedd7fd13a))
* add Settings page with Appearance and Transcription Models ([f4fb332](https://github.com/nurmuhamadas/infinitescribe/commit/f4fb332600642710bb4a5b380e17998183c86d31))
* add shared app state and shimmer skeleton ([80b3af2](https://github.com/nurmuhamadas/infinitescribe/commit/80b3af2bcefcd520ef1f406cd74f0bb43a69ff15))
* add system requirements, compute diagnostics, and troubleshooting modals ([#74](https://github.com/nurmuhamadas/infinitescribe/issues/74)) ([73d4965](https://github.com/nurmuhamadas/infinitescribe/commit/73d49658f2b9e9015ae3c6e3de8573ee7439af6f))
* **backend:** add postgres and async sqlalchemy foundation ([2da7c80](https://github.com/nurmuhamadas/infinitescribe/commit/2da7c808b341c345dcf7770b9ada860e03c21bab))
* **backend:** add PostgreSQL and async SQLAlchemy foundation ([c4fc0de](https://github.com/nurmuhamadas/infinitescribe/commit/c4fc0ded594b313be7363795c710d420dc719a62))
* **backend:** Backend liveness API with FastAPI health endpoint ([ecf1b79](https://github.com/nurmuhamadas/infinitescribe/commit/ecf1b7923fd5fe0ab3004ef9b978957ee09dadaf))
* **be:** add --version flag to infinitescribe CLI ([#138](https://github.com/nurmuhamadas/infinitescribe/issues/138)) ([4817da0](https://github.com/nurmuhamadas/infinitescribe/commit/4817da04527ce2c841f331cdba6a6946f413d7ad))
* **be:** add files foundation, capabilities, upload, list, and project file_count ([#50](https://github.com/nurmuhamadas/infinitescribe/issues/50)) ([8e1bf31](https://github.com/nurmuhamadas/infinitescribe/commit/8e1bf31cdd5a87734a412672299bc263c20d1727))
* **be:** add transcription worker, segments persistence, startup recovery, and retry API ([#53](https://github.com/nurmuhamadas/infinitescribe/issues/53)) ([4752a0d](https://github.com/nurmuhamadas/infinitescribe/commit/4752a0d945c6b76914b9b7e56de431f00e98a41d))
* **be:** complete PyPI metadata and bundle root README and license ([#139](https://github.com/nurmuhamadas/infinitescribe/issues/139)) ([6df3663](https://github.com/nurmuhamadas/infinitescribe/commit/6df3663b6d762a056986a8a365e2b7262ecfdb57))
* **be:** migrate local storage to SQLite with auto-migrations and platformdirs ([#123](https://github.com/nurmuhamadas/infinitescribe/issues/123)) ([29b1a2e](https://github.com/nurmuhamadas/infinitescribe/commit/29b1a2e3a1028a0f90b499cc624cbaf86255a615))
* **be:** sanitize user-facing error messages for model downloads and transcriptions ([#148](https://github.com/nurmuhamadas/infinitescribe/issues/148)) ([afc4be6](https://github.com/nurmuhamadas/infinitescribe/commit/afc4be62250642b760ec61f22a3570632a423bac))
* **be:** support all 100 faster-whisper languages ([#111](https://github.com/nurmuhamadas/infinitescribe/issues/111)) ([5c298b3](https://github.com/nurmuhamadas/infinitescribe/commit/5c298b34d9789c99960c097281294592a3c905ce))
* **be:** trim PyPI README to user-facing sections and link docs ([2f08228](https://github.com/nurmuhamadas/infinitescribe/commit/2f082285fe10b3059c9f330b4fd881660923804b))
* cascade-delete Folders and update Project delete warning ([#32](https://github.com/nurmuhamadas/infinitescribe/issues/32)) ([1400dfe](https://github.com/nurmuhamadas/infinitescribe/commit/1400dfe7561c925dfdfc331dd0656efdc167f84a))
* create and list Folders in Project left panel ([#28](https://github.com/nurmuhamadas/infinitescribe/issues/28)) ([de92d7c](https://github.com/nurmuhamadas/infinitescribe/commit/de92d7c42b37a22afa31f6b98787d632d8cc2fe8))
* create project endpoint and dialog ([#15](https://github.com/nurmuhamadas/infinitescribe/issues/15)) ([6c189bf](https://github.com/nurmuhamadas/infinitescribe/commit/6c189bf3c85889571e532269193f56b2a25e6357))
* **fe:** add Docs link to navigation bar ([#161](https://github.com/nurmuhamadas/infinitescribe/issues/161)) ([b1b80ff](https://github.com/nurmuhamadas/infinitescribe/commit/b1b80ffcfcb4f6e7863813b3d078815654414af8))
* **fe:** add drag-and-drop folder move with reusable dnd kit ([#35](https://github.com/nurmuhamadas/infinitescribe/issues/35)) ([0b79c1e](https://github.com/nurmuhamadas/infinitescribe/commit/0b79c1e7688c7cc4e19525ff5429362d6c7748b2))
* **fe:** add Files list and Upload File modal ([#51](https://github.com/nurmuhamadas/infinitescribe/issues/51)) ([07cc31b](https://github.com/nurmuhamadas/infinitescribe/commit/07cc31b8e42e0249a5e82f26325805a4f043d406))
* **fe:** add first-time Home navbar tour with Open Settings handoff ([#162](https://github.com/nurmuhamadas/infinitescribe/issues/162)) ([07b00b3](https://github.com/nurmuhamadas/infinitescribe/commit/07b00b3223bd7c0bc5c37a643ae14c5b48d89c81))
* **fe:** add first-time Settings (/settings) tour ([#164](https://github.com/nurmuhamadas/infinitescribe/issues/164)) ([dde4c00](https://github.com/nurmuhamadas/infinitescribe/commit/dde4c00d07df2d9f980c9b21097d89c377d84f03))
* **fe:** add Folder navigation, URL routing, and workspace grid ([#29](https://github.com/nurmuhamadas/infinitescribe/issues/29)) ([a82671e](https://github.com/nurmuhamadas/infinitescribe/commit/a82671e8e0f7a49c02d171d2ecafa0cc45d06296))
* **fe:** add in-modal voice recording to Upload File dialog ([#52](https://github.com/nurmuhamadas/infinitescribe/issues/52)) ([9bf6937](https://github.com/nurmuhamadas/infinitescribe/commit/9bf693708a557d0a1c426b9f579f170477b1882c))
* **fe:** add left tree expand/collapse and ancestor auto-expand ([#34](https://github.com/nurmuhamadas/infinitescribe/issues/34)) ([a4273c9](https://github.com/nurmuhamadas/infinitescribe/commit/a4273c9c2f5810653a5e00eab689198e597facda))
* **fe:** add navbar theme switcher and persistence ([#72](https://github.com/nurmuhamadas/infinitescribe/issues/72)) ([7a9f3a9](https://github.com/nurmuhamadas/infinitescribe/commit/7a9f3a926cd20ba09ea741d04eb92ca080d56ad1))
* **fe:** add progressive 3-stage Project detail tour ([#163](https://github.com/nurmuhamadas/infinitescribe/issues/163)) ([9cec237](https://github.com/nurmuhamadas/infinitescribe/commit/9cec237a5d710859ee75078cca11c3e495a01b82))
* **fe:** add searchable 100-language Combobox and Cantonese compatibility UX ([#114](https://github.com/nurmuhamadas/infinitescribe/issues/114)) ([fe7a776](https://github.com/nurmuhamadas/infinitescribe/commit/fe7a7764414093fcc955cae58d8a61a7d2e349fb))
* **fe:** make file table rows clickable, add Open File menu action, and style table scrollbar ([03169e7](https://github.com/nurmuhamadas/infinitescribe/commit/03169e7f73661fb348d41ff85b8656ad4ef0a21c))
* **fe:** redesign UI with base-vega preset and Studio Paper theme ([23ebeae](https://github.com/nurmuhamadas/infinitescribe/commit/23ebeaecbdd43b78b720b23af4e368da710dfceb))
* **fe:** refine Folder workspace header, section counts, empty state, and back link ([1819f44](https://github.com/nurmuhamadas/infinitescribe/commit/1819f44ec4f624b505dd2df638aef98c032f964e))
* **fe:** search folders within current folder subtree ([#33](https://github.com/nurmuhamadas/infinitescribe/issues/33)) ([77b5221](https://github.com/nurmuhamadas/infinitescribe/commit/77b5221212f455d9b4381b41de0306f8e22d7801))
* **fe:** support custom trigger variant, size, and children in ActionsMenu ([41b1e99](https://github.com/nurmuhamadas/infinitescribe/commit/41b1e99c888fefd57b4c432aed9eb58f11e8b517))
* **files:** add download, rename, delete, and cascade disk cleanup ([#55](https://github.com/nurmuhamadas/infinitescribe/issues/55)) ([b17d2c4](https://github.com/nurmuhamadas/infinitescribe/commit/b17d2c4e4ba0ee273955d3b8c4c178eaf30382d9))
* **frontend:** report backend health on the Home view ([e819a87](https://github.com/nurmuhamadas/infinitescribe/commit/e819a87a328eb5fa8da054d6313687c7240f7f22))
* **frontend:** scaffold React shell with design system and router ([4f04f9d](https://github.com/nurmuhamadas/infinitescribe/commit/4f04f9d78dae4e9fc7d756bc4d250567e15f202f))
* **frontend:** scaffold React shell with design system and router ([e890d19](https://github.com/nurmuhamadas/infinitescribe/commit/e890d1945c586000457fd286ebaa800fbe32ac78))
* implement folder renaming ([#30](https://github.com/nurmuhamadas/infinitescribe/issues/30)) ([e90dab7](https://github.com/nurmuhamadas/infinitescribe/commit/e90dab7d7631dbfe0eaa625bb6a172da86b02895))
* move files via modal/DnD and support subtree file search ([#56](https://github.com/nurmuhamadas/infinitescribe/issues/56)) ([3a35c0f](https://github.com/nurmuhamadas/infinitescribe/commit/3a35c0f1e3b44020e26344c437f671cebd0b8bdd))
* move folders via Move modal ([#31](https://github.com/nurmuhamadas/infinitescribe/issues/31)) ([7491f9e](https://github.com/nurmuhamadas/infinitescribe/commit/7491f9e1eaa984b30599e1e9b545f210f21dd1ce))
* **projects:** add hover micro-interaction to project card ([5f71a59](https://github.com/nurmuhamadas/infinitescribe/commit/5f71a59235763cfeeb408bc91f45750a423b53b0))
* **settings:** add transcription defaults and upload dialog integration ([#75](https://github.com/nurmuhamadas/infinitescribe/issues/75)) ([1c65d9b](https://github.com/nurmuhamadas/infinitescribe/commit/1c65d9b7c6fb5ae3e25e85fb097fa52b3a88f72b))
* **web:** add feature deep-dive showcase and interactive export re-segmentation demo ([#85](https://github.com/nurmuhamadas/infinitescribe/issues/85)) ([09344a9](https://github.com/nurmuhamadas/infinitescribe/commit/09344a9c55b936072d2f11b3d267c838dbf54284))
* **web:** add Hero with acoustic canvas, parallax visual, quickstart, and closing CTA ([#87](https://github.com/nurmuhamadas/infinitescribe/issues/87)) ([7251f42](https://github.com/nurmuhamadas/infinitescribe/commit/7251f42923cadd9ef2f13cef74ee0102967c5f06))
* **web:** add opposing scroll-linked motion to feature showcase rows ([#85](https://github.com/nurmuhamadas/infinitescribe/issues/85)) ([3031695](https://github.com/nurmuhamadas/infinitescribe/commit/30316955334a43ec9b078a1d514ec01756e272ad))
* **web:** add production-only Vercel Web Analytics ([b8cbbcd](https://github.com/nurmuhamadas/infinitescribe/commit/b8cbbcd2e4a34bfd7c15ddf3656c87eed036a352))
* **web:** add pure-CSS layered surface rhythm for middle landing sections ([#98](https://github.com/nurmuhamadas/infinitescribe/issues/98)) ([be934dc](https://github.com/nurmuhamadas/infinitescribe/commit/be934dc1c12cf059b92fa1c4895366296f104e86))
* **web:** add zero-JS editorial FAQ section, FAQPage JSON-LD, and glossary alignment ([#100](https://github.com/nurmuhamadas/infinitescribe/issues/100)) ([9fd022a](https://github.com/nurmuhamadas/infinitescribe/commit/9fd022a472364428c2d1e793a982a72f703b8859))
* **web:** build sticky 4-stage interactive product walkthrough on / ([#84](https://github.com/nurmuhamadas/infinitescribe/issues/84)) ([ea825ec](https://github.com/nurmuhamadas/infinitescribe/commit/ea825ec7a36c97f06ddb874e4d0cd30c06c7dda1))
* **web:** canonical domain, SEO/GEO metadata, OG image, and discovery files ([#95](https://github.com/nurmuhamadas/infinitescribe/issues/95)) ([70a11a5](https://github.com/nurmuhamadas/infinitescribe/commit/70a11a515d7101a8e0e3b76b1c741dfbe25fbf80))
* **web:** default to dark mode with unified 2-state toggle ([#112](https://github.com/nurmuhamadas/infinitescribe/issues/112)) ([21742c1](https://github.com/nurmuhamadas/infinitescribe/commit/21742c19b89f40506356c9c9525b2ede5aa673fd))
* **web:** harden accessibility for tap targets, waveform slider, ARIA tabs, and skip nav ([#99](https://github.com/nurmuhamadas/infinitescribe/issues/99)) ([0c050b7](https://github.com/nurmuhamadas/infinitescribe/commit/0c050b7805ff4d4ef94cfb86b2c69a18dce9fd05))
* **web:** redesign Open Graph image in dark mode ([#110](https://github.com/nurmuhamadas/infinitescribe/issues/110)) ([1fbd335](https://github.com/nurmuhamadas/infinitescribe/commit/1fbd3350dffb93ac179c293ac756a085f1ee39f8))
* **web:** scaffold myscribe-web with Studio Paper shell and ADR 0004 ([#82](https://github.com/nurmuhamadas/infinitescribe/issues/82)) ([67e48dd](https://github.com/nurmuhamadas/infinitescribe/commit/67e48dda7ad0b4122653b74cf11df1898ef3e9b4))
* **web:** show active version badge in docs navbar ([cffdf0d](https://github.com/nurmuhamadas/infinitescribe/commit/cffdf0d64b31f71aa96f6e7287ed6e5388733486))
* **web:** tune product walkthrough scroll pacing and remove autoplay ([#97](https://github.com/nurmuhamadas/infinitescribe/issues/97)) ([8b745e1](https://github.com/nurmuhamadas/infinitescribe/commit/8b745e160536c4ac22d576e21cdc0cd4d6a07c17))
* **web:** update copy, walkthrough, docs, and llms*.txt for 100 languages ([#113](https://github.com/nurmuhamadas/infinitescribe/issues/113)) ([c37de6a](https://github.com/nurmuhamadas/infinitescribe/commit/c37de6a5e9ebe75a5f13abf685db0e574e1b1468))


### Bug Fixes

* address review findings for projects list ([88c0e8d](https://github.com/nurmuhamadas/infinitescribe/commit/88c0e8d7fe2e277dfdf3f4e754d6c86ab163756c))
* **backend:** address review feedback on persistence foundation ([108581c](https://github.com/nurmuhamadas/infinitescribe/commit/108581c0c19817eb18a8667411837f2e54e09381))
* **be:** prioritize HF auth errors over local permission check and clean up review findings ([16adbfb](https://github.com/nurmuhamadas/infinitescribe/commit/16adbfb7e0b2a1b18edf2b01162a0ca58a52cb6d))
* **ci:** add python-multipart dependency and await sheet focus in test ([7a295eb](https://github.com/nurmuhamadas/infinitescribe/commit/7a295eb864cf45279b7090109a24cd7f420eb4b2))
* **ci:** pin pnpm version and format backend files ([6d2b9dd](https://github.com/nurmuhamadas/infinitescribe/commit/6d2b9dd7fef80ed3904ebd7bad3c25264e2c2a8e))
* **ci:** use localhost for MYSCRIBE_DB_HOST to match defaults test ([596a3a3](https://github.com/nurmuhamadas/infinitescribe/commit/596a3a31afb0bb47535f64b2d5a869bbac640bd8))
* **cli:** close active SSE streams on shutdown for clean Ctrl+C exit ([fefb2af](https://github.com/nurmuhamadas/infinitescribe/commit/fefb2afd84119952b47a3efd9e59fe948664ea24)), closes [#149](https://github.com/nurmuhamadas/infinitescribe/issues/149)
* **compute:** probe only cuBLAS 12 for CTranslate2 4.9.3 while keeping cuDNN fallback ([812e902](https://github.com/nurmuhamadas/infinitescribe/commit/812e902eeb37331e5dc399688c8e63545da72495))
* **compute:** tighten CUDA error matching and avoid double CPU retry ([74d2482](https://github.com/nurmuhamadas/infinitescribe/commit/74d24822926709bc6cf4fe63d63de8bd97e01526))
* **compute:** verify CUDA 12/cuDNN 9 libs, auto-fallback to CPU, and update GPU guidance ([#151](https://github.com/nurmuhamadas/infinitescribe/issues/151)) ([f84e505](https://github.com/nurmuhamadas/infinitescribe/commit/f84e50550fb2321ec21ff2a11d2205f9fed8cdff))
* **fe:** address code review findings for [#114](https://github.com/nurmuhamadas/infinitescribe/issues/114) ([c0aac49](https://github.com/nurmuhamadas/infinitescribe/commit/c0aac496ec36fa45a082569fe2262b4b90212ca6))
* **fe:** align row actions menu test and formatting after rebase ([#55](https://github.com/nurmuhamadas/infinitescribe/issues/55)) ([e89020e](https://github.com/nurmuhamadas/infinitescribe/commit/e89020ed570eee507007d3e778a22990ffe04973))
* **fe:** avoid duplicate GET /folders refetch on folder creation ([c483705](https://github.com/nurmuhamadas/infinitescribe/commit/c483705af57b47284fb6506616c72583cf277a73))
* **fe:** prevent long filenames from overflowing upload file dialog ([5d19c41](https://github.com/nurmuhamadas/infinitescribe/commit/5d19c417129a231ff8a5ca964cf6e5fb3de714d5))
* **frontend:** address PR review on the health path ([db220e0](https://github.com/nurmuhamadas/infinitescribe/commit/db220e00eb9aebb4fb3117c883a0ef2aa6321ea3))
* **frontend:** address review feedback on boundaries and naming ([e90eb42](https://github.com/nurmuhamadas/infinitescribe/commit/e90eb42e793f3b29b1ba0e7124eb59c5274a2bfb))
* **frontend:** address review feedback on the health client ([6bee388](https://github.com/nurmuhamadas/infinitescribe/commit/6bee3888d86843b5d6e36875beff1ac49fd87b08))
* harden worker DB reads, PyAV pin, SSE reconnect, and CUDA OOM fallback ([#54](https://github.com/nurmuhamadas/infinitescribe/issues/54)) ([db28e5d](https://github.com/nurmuhamadas/infinitescribe/commit/db28e5d3bdcaab35978e1b62f039837dc481ab15))
* install dialog overflow/close, subtle scrollbar, make check, and shared fixture ([2d5c8f6](https://github.com/nurmuhamadas/infinitescribe/commit/2d5c8f6685be7b5a0f0738bc7d436ee3f4682893))
* make v1 mount and CORS settings observable ([e8dd08e](https://github.com/nurmuhamadas/infinitescribe/commit/e8dd08ef9a40a5c985b0a9392d7826bcc8a4a837))
* **models:** resolve large-v3-turbo to mobiuslabsgmbh repo across download, cache, manual install, and docs ([#150](https://github.com/nurmuhamadas/infinitescribe/issues/150)) ([cc34971](https://github.com/nurmuhamadas/infinitescribe/commit/cc34971accdffdddce07e56c01879270911bef2d))
* prevent dropdown menu items from wrapping onto two lines ([8c14379](https://github.com/nurmuhamadas/infinitescribe/commit/8c143791425aa61eb0e5ccd99914d0c12aab044c))
* prevent edit dialog reset during cache invalidation and improve card menu button ([f9fbce2](https://github.com/nurmuhamadas/infinitescribe/commit/f9fbce2eeb59dff51c25fdfdf231fd0b092be070))
* show user-friendly error message in create project dialog ([cc43a05](https://github.com/nurmuhamadas/infinitescribe/commit/cc43a058bf83853ef07ae6b057eba9907523fa13))
* stack export format options vertically and use has-focus-visible ([abeb2fc](https://github.com/nurmuhamadas/infinitescribe/commit/abeb2fcc828415c54ba2f724f9e091354fef207e))
* update icon component and adjust button size in project card ([814200e](https://github.com/nurmuhamadas/infinitescribe/commit/814200ef3887c4984671049136962cad67096275))
* **web:** address code review findings for accessibility hardening ([#99](https://github.com/nurmuhamadas/infinitescribe/issues/99)) ([67de1fb](https://github.com/nurmuhamadas/infinitescribe/commit/67de1fbd5ea751607b00074de4e25b9fd2e5adf3))
* **web:** address code review findings for docs styles and smoke test ([d74d2cc](https://github.com/nurmuhamadas/infinitescribe/commit/d74d2cc5b01449ff2b6c3c238ae39954d302880b))
* **web:** address code review findings in feature showcase and export demo ([#85](https://github.com/nurmuhamadas/infinitescribe/issues/85)) ([cd7d3c0](https://github.com/nurmuhamadas/infinitescribe/commit/cd7d3c015f667e6f987aafe20fde76f9d5b4ace9))
* **web:** address code review findings in font fallbacks, quickstart fade, and hero idle helpers ([#96](https://github.com/nurmuhamadas/infinitescribe/issues/96)) ([f0fb659](https://github.com/nurmuhamadas/infinitescribe/commit/f0fb659b65a87db36e9479f0beba6517b18c3ec2))
* **web:** address code review findings in hero and quickstart ([#87](https://github.com/nurmuhamadas/infinitescribe/issues/87)) ([a20ad88](https://github.com/nurmuhamadas/infinitescribe/commit/a20ad881d23d4ac9e4e011db90c68af5a5c808b6))
* **web:** address code review findings in product walkthrough ([#84](https://github.com/nurmuhamadas/infinitescribe/issues/84)) ([7b6a545](https://github.com/nurmuhamadas/infinitescribe/commit/7b6a545ca4c144bbc778651ae95897e5489a586b))
* **web:** address code review findings in surface rhythm CSS ([#98](https://github.com/nurmuhamadas/infinitescribe/issues/98)) ([0404a21](https://github.com/nurmuhamadas/infinitescribe/commit/0404a21c65c105e7e9e9d8de642c5ed2d0a616be))
* **web:** align footer seam crosshair and rename recessed surface token ([5241965](https://github.com/nurmuhamadas/infinitescribe/commit/5241965dca13d388ba61ef62ab9f53a2583656a2))
* **worker:** transition File to failed on unexpected worker errors ([c8049f8](https://github.com/nurmuhamadas/infinitescribe/commit/c8049f8a392b5d2cfc06f429efb722fcb3afa3bb))


### Performance Improvements

* **web:** inline stylesheets and align playback speed aria-label ([#101](https://github.com/nurmuhamadas/infinitescribe/issues/101)) ([61e1a2d](https://github.com/nurmuhamadas/infinitescribe/commit/61e1a2d305a7827696f410b1215d8e43786b77de))
* **web:** overhaul initial-load hydration, mobile hero canvas budget, font preloads, and quickstart scrollbar ([#96](https://github.com/nurmuhamadas/infinitescribe/issues/96)) ([fc7108c](https://github.com/nurmuhamadas/infinitescribe/commit/fc7108c7d963a593ef1501f1efeff30b1ec1b2ee))
