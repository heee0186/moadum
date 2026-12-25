/* ===============================================================
   모아둠 (MOADUM) - app.js
   ===============================================================
   ★ 글씨를 바꾸고 싶으면 아래 [1. 화면 문구]만 수정하세요.
   ★ 따옴표 안쪽의 글자만 바꾸고, 쉼표(,)는 남겨두세요.
   ★ 수정 후 GitHub에 저장하면 Vercel이 자동 배포합니다.
   ★ 날짜 계산과 Supabase 연결 코드는 아래쪽에 있으므로
      글씨를 수정할 때 건드릴 필요가 없습니다.
   ★ HTML 태그는 화면을 만드는 코드라서 문구와 분리했습니다.
   =============================================================== */
(() => {
  'use strict';

  // =============================================================
  // [1. 화면 문구] ★ 여기만 수정하면 됩니다 ★
  // =============================================================
  const TEXT = {
    // (1) 웹앱 첫 화면
    brand:           'MOADUM',
    mainEyebrow:     'A LITTLE SPACE FOR EVERYTHING',
    mainTitle:       '모아둠',
    mainSubtitle:    '바로가기 모음집',

    // (2) 글 모음 타일 및 페이지
    libraryTile:     '메모장 참고',
    libraryTitle:    '메모장 참고',
    todayTab:        '오늘',
    allTab:          '전체',
    searchPlaceholder: '글 내용 검색',

    // (3) 첫 번째~네 번째 글 모음: 고정 화면 라벨
    firstLabel:      '특성',
    secondLabel:     '도 기도',
    thirdLabel:      '오영 기도',
    fourthLabel:     '일일공부',
    fifthLabel:      '영보'
  };

  // =============================================================
  // [2. 앱 기본 설정] 이하 일반적으로 수정할 필요 없음
  // =============================================================
  const APP_VERSION = '2026.12.21-나중에볼것';
  const ROOT = document.getElementById('app');
  const KEY = 'my-simple-hub-v1'; // 기존 로컬 데이터와 호환
  const SESSION_KEY = 'my-simple-hub-session';
  const GROUP_ORDER = ['first','eight','third','fixed','extra'];
  // 다섯 번째 모음(extra)만 글 개수를 자유롭게 늘리고 줄일 수 있어요.
  const FLEX_GROUPS = ['extra'];
  const MAX_FLEX_ARTICLES = 300;
  const cfg = window.HUB_CONFIG || {};
  const remote = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  let state;
  let busy = false;
  let remoteStatus = remote ? '연결 중' : '이 브라우저만 저장';
  // Supabase를 쓰는 동안은 실제 서버 데이터를 받기 전까지 기본 화면을 보여주지 않습니다.
  let initialLoad = remote ? 'loading' : 'ready';
  let selectedDate = koreanToday();
  let activeReadTab = 'today';
  let allFilter = 'first';
  let searchQuery = '';
  let adminTab = 'links';
  let editGroup = 'first';
  let editNumber = 1;
  let iconEditing = -1;
  let toastTimer;
  let session = null;
  let lastSaveTime = null;
  const storageAvailable = (() => {
    try { localStorage.setItem('__hub_storage_test__','1'); localStorage.removeItem('__hub_storage_test__'); return true; }
    catch (_) { return false; }
  })();

  // =============================================================
  // [3. 아이콘] 모든 타일의 SVG 모양 / 아이콘 파일 업로드
  // =============================================================
  const SYMBOLS = {
    spark: '<path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3z"/>',
    video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    users: '<path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 20v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8"/>',
    book: '<path d="M12 7C9 5 6 5 3 6v14c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zM12 7v14"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    star: '<path d="m12 2 3.1 6.4 7.1 1-5.1 5 .9 7.1-6-3.3-6 3.3.9-7.1-5.1-5 7.1-1z"/>',
    document: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7"/>',
    bookmark: '<path d="M5 3h14v18l-7-5-7 5z"/>',
    music: '<path d="M9 19V6l12-3v13M9 9l12-3"/><circle cx="6" cy="19" r="3"/><circle cx="18" cy="16" r="3"/>',
    home: '<path d="m3 11 9-8 9 8v10h-6v-6H9v6H3z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 19 6-6 3 3 3-4 5 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
    phone: '<path d="M8 3H5L3 7c2 8 6 12 14 14l4-2v-3l-5-2-2 3c-3-1-5-3-7-7l3-2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
    map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
    clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6m-6 4h6"/>',
    cloud: '<path d="M6 18a5 5 0 0 1-.3-10A7 7 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    bolt: '<path d="m13 2-9 11h7l-1 9 10-12h-7z"/>',
    gift: '<rect x="3" y="10" width="18" height="11"/><path d="M2 7h20v4H2zM12 7v14M12 7c-7 0-7-6-3-6 2 0 3 3 3 6zm0 0c7 0 7-6 3-6-2 0-3 3-3 6z"/>',
    coffee: '<path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M8 2v3m5-3v3"/>',
    pen: '<path d="m3 21 4-1 13-13-3-3L4 17zM15 6l3 3"/>',
    camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
    up: '<path d="M7 17 17 7M8 7h9v9"/>',
    right: '<path d="m5 12 14 0m-6-6 6 6-6 6"/>',
    left: '<path d="m19 12-14 0m6-6-6 6 6 6"/>',
    chevl: '<path d="m15 18-6-6 6-6"/>',
    chevr: '<path d="m9 18 6-6-6-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a2 2 0 0 0 .4 2.2l-2 2a2 2 0 0 0-2.2-.4 2 2 0 0 0-1.6 1.6h-2.8a2 2 0 0 0-1.6-1.6 2 2 0 0 0-2.2.4l-2-2a2 2 0 0 0 .4-2.2 2 2 0 0 0-1.6-1.6v-2.8A2 2 0 0 0 5.8 9a2 2 0 0 0-.4-2.2l2-2a2 2 0 0 0 2.2.4 2 2 0 0 0 1.6-1.6h2.8a2 2 0 0 0 1.6 1.6 2 2 0 0 0 2.2-.4l2 2a2 2 0 0 0-.4 2.2 2 2 0 0 0 1.6 1.6v2.8a2 2 0 0 0-1.6 1.6z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    pin: '<path d="m16 3 5 5-4 1-3 3-2 9-2-9-3-3-4-1 5-5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    undo: '<path d="M9 9H4V4M4 9a8 8 0 1 1-.1 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    logout: '<path d="M10 17l5-5-5-5m5 5H3m10-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>'
  };
  const ICON_OPTIONS = [
    ['video','영상'],['folder','폴더'],['search','검색'],['layers','모아보기'],
    ['users','사람'],['book','책'],['globe','지구'],['link','링크'],
    ['calendar','달력'],['heart','하트'],['star','별'],['document','문서'],
    ['bookmark','북마크'],['music','음악'],['home','집'],['image','이미지'],
    ['mail','메일'],['phone','전화'],['clock','시계'],['map','지도'],
    ['clipboard','목록'],['cloud','클라우드'],['play','재생'],['bolt','번개'],
    ['gift','선물'],['coffee','커피'],['pen','연필'],['camera','카메라']
  ];
  const MAX_ICON_BYTES = 2 * 1024 * 1024;
  const MAX_ICON_DATA_LENGTH = 240000; // 업로드한 그림은 128px PNG로 줄여 저장
  const isIconImage = (value) => typeof value === 'string' && value.length <= MAX_ICON_DATA_LENGTH && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value);
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg = (key, size='') => `<svg class="icon ${size ? 'icon-'+size : ''}" viewBox="0 0 24 24" aria-hidden="true">${SYMBOLS[key] || SYMBOLS.book}</svg>`;
  function tileIcon(link,size='lg'){
    return isIconImage(link?.image)
      ? `<img class="tile-image ${size==='lg'?'':'tile-image-small'}" alt="" src="${e(link.image)}">`
      : svg(SYMBOLS[link?.icon] ? link.icon : 'folder',size);
  }
  // 외부 SVG에서 코드/외부 파일 참조를 제거한 후 캔버스에 그려 PNG로 저장합니다.
  function safeSvgSource(text){
    if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('지원하지 않는 SVG 형식이에요.');
    const doc=new DOMParser().parseFromString(text,'image/svg+xml');
    if(doc.querySelector('parsererror') || doc.documentElement?.localName!=='svg')throw Error('올바른 SVG 파일을 선택해 주세요.');
    const tags=new Set('svg g path rect circle ellipse polygon polyline line defs linearGradient radialGradient stop text tspan clipPath'.toLowerCase().split(' '));
    const attrs=new Set('xmlns viewBox width height fill fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity opacity d cx cy r rx ry x y x1 y1 x2 y2 points transform offset stop-color stop-opacity gradientUnits gradientTransform fx fy id clip-path font-size font-family font-weight text-anchor'.toLowerCase().split(' '));
    const clean=(el)=>{
      for(const child of [...el.children]){
        if(!tags.has(child.localName.toLowerCase()))child.remove();
        else clean(child);
      }
      for(const attr of [...el.attributes]){
        const key=attr.name.toLowerCase(),v=attr.value;
        const safeReference=/^url\(#[a-zA-Z_][\w-]*\)$/.test(v);
        if(!attrs.has(key) || /[<>]/.test(v) || (/(?:url\(|javascript:|data:|https?:)/i.test(v) && !safeReference))el.removeAttribute(attr.name);
      }
    };
    clean(doc.documentElement);
    doc.documentElement.setAttribute('xmlns','http://www.w3.org/2000/svg');
    return new XMLSerializer().serializeToString(doc.documentElement);
  }
  async function convertIconFile(file){
    if(file.size > MAX_ICON_BYTES)throw Error('이미지는 2MB 이하로 선택해 주세요.');
    const isSvg=file.type==='image/svg+xml' || /\.svg$/i.test(file.name);
    const rasterTypes=['image/png','image/jpeg','image/webp'];
    if(!isSvg && !rasterTypes.includes(file.type))throw Error('PNG, JPG, WEBP, SVG 이미지만 지원해요.');
    const blob=isSvg?new Blob([safeSvgSource(await file.text())],{type:'image/svg+xml'}):file;
    const url=URL.createObjectURL(blob);
    try{
      const img=await new Promise((resolve,reject)=>{
        const element=new Image();
        element.onload=()=>resolve(element);
        element.onerror=()=>reject(Error('이미지를 읽을 수 없어요. 다른 파일을 선택해 주세요.'));
        element.src=url;
      });
      if(!img.naturalWidth || !img.naturalHeight)throw Error('크기를 확인할 수 없는 이미지예요.');
      const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('브라우저에서 이미지 처리가 지원되지 않아요.');
      const ratio=Math.min(112/img.naturalWidth,112/img.naturalHeight);
      const w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;
      ctx.clearRect(0,0,128,128);
      ctx.drawImage(img,(128-w)/2,(128-h)/2,w,h);
      const result=canvas.toDataURL('image/png');
      if(!isIconImage(result))throw Error('이미지가 너무 복잡해요. 작은 이미지로 다시 시도해 주세요.');
      return result;
    }finally{URL.revokeObjectURL(url);}
  }
  const monday = ['일','월','화','수','목','금','토'];
  function koreanToday() {
    return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  }
  function parseDate(str){const [y,m,d]=str.split('-').map(Number);return new Date(Date.UTC(y,m-1,d));}
  function isoDate(d){return d.toISOString().slice(0,10);}
  function addDays(str,n){const d=parseDate(str);d.setUTCDate(d.getUTCDate()+n);return isoDate(d);}
  function dayDiff(a,b){return Math.round((parseDate(a).getTime()-parseDate(b).getTime())/86400000);}
  function mod(a,n){return ((a%n)+n)%n;}
  function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && isoDate(parseDate(s))===s;}
  function fmtDate(str,weekday=true){if(!validDate(str))return str;const d=parseDate(str);return `${d.getUTCFullYear()}년 ${d.getUTCMonth()+1}월 ${d.getUTCDate()}일${weekday?' '+monday[d.getUTCDay()]+'요일':''}`;}
  function fmtShort(str){if(!validDate(str))return str;const d=parseDate(str);return `${d.getUTCMonth()+1}.${d.getUTCDate()}`;}
  function monthDays(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate();}
  // =============================================================
  // [4. 데이터 구성 · 이전 버전 자동 호환]
  // 기존 세 번째(fixed)의 1~13번 글은 새 네 번째 모음으로 옮깁니다.
  // 과거 14번 글은 안전하게 unusedOldArticle14 속성에 보관합니다.
  // =============================================================
  function defaultState(){
    const mk=(prefix,i)=>({
      title:`${i}번 말씀`,
      body:`[예시 글 ${i}]\n\n${prefix}의 ${i}번 원문을 관리자 화면에서 입력해 주세요.\n줄바꿈과 문단을 그대로 유지해서 보여줍니다.`
    });
    return {
      schema:2,
      siteTitle:'모아둠',
      featureIcon:'book',featureImage:'',
      links:[
        {name:'Zoom',url:'',icon:'video',image:''},
        {name:'나중에 볼 것',url:'',icon:'bookmark',image:'',kind:'inbox'},
        {name:'자료실',url:'',icon:'folder',image:''},
        {name:'경전검색',url:'',icon:'search',image:''},
        {name:'모아보기',url:'',icon:'layers',image:''},
        {name:'할 사람 찾기',url:'',icon:'users',image:'',kind:'finder'}
      ],
      roster:['김득중','김명세','김삼희','金세활','김영운','金완석','金재완','김정훈','김종희','김주팔','김팔득','김희권','박완세','박희순','유영덕','이세영','이세희','임승희','임영훈','채보활'],
      groups:{
        first:{title:'특성',articles:Array.from({length:4},(_,i)=>mk('5일 구간',i+1))},
        eight:{title:'도둠터 기도',articles:Array.from({length:8},(_,i)=>mk('8일 순환',i+1))},
        third:{title:'오영학교 기도',articles:Array.from({length:8},(_,i)=>mk('정지 가능한 8일 순환',i+1))},
        fixed:{title:'일일공부',articles:Array.from({length:13},(_,i)=>mk('고정 및 매일 순환',i+1))},
        extra:{title:'영보',articles:[{title:'1번',body:''}]}
      },
      rules:{
        firstMode:'restart',firstAnchor:'2026-10-01',
        eightAnchor:'2026-10-13',thirdAnchor:'2026-10-13',fixedAnchor:'2026-10-13'
      },
      adjustments:{extraDays:[],pauseDays:[],fixedPauseDays:[]},
      unusedOldArticle14:null
    };
  }

  function normalise(incoming){
    const def=defaultState();
    if(!incoming || typeof incoming!=='object')return def;
    if(typeof incoming.siteTitle==='string')def.siteTitle=incoming.siteTitle.slice(0,70);
    if(SYMBOLS[incoming.featureIcon])def.featureIcon=incoming.featureIcon;
    if(isIconImage(incoming.featureImage))def.featureImage=incoming.featureImage;
    if(Array.isArray(incoming.links)){
      def.links=incoming.links.slice(0,40).map(x=>({
        name:String(x?.name||'새 링크').slice(0,150),
        url:String(x?.url||'').slice(0,2000),
        icon:SYMBOLS[x?.icon]?x.icon:'folder',
        image:isIconImage(x?.image)?x.image:'',
        ...(x?.mobileView===true?{mobileView:true}:{}),
        ...(x?.kind==='inbox'?{kind:'inbox',url:''}:x?.kind==='finder'?{kind:'finder',url:''}:{})
      }));
    }
    // '나중에 볼 것' 타일은 하나만 둡니다. 없으면 두 번째 칸에 넣어요.
    const inboxAt=def.links.findIndex(l=>l.kind==='inbox');
    def.links=def.links.filter((l,i)=>l.kind!=='inbox'||i===inboxAt);
    if(inboxAt<0)def.links.splice(Math.min(1,def.links.length),0,{name:'나중에 볼 것',url:'',icon:'bookmark',image:'',kind:'inbox'});

    for(const key of GROUP_ORDER){
      const g=incoming.groups?.[key];
      if(!g || typeof g!=='object')continue;
      let title=String(g.title??def.groups[key].title).slice(0,90);
      // 3모음 → 4모음 업그레이드 시 옛 기본 제목만 바꿉니다.
      if(key==='fixed' && title==='오영학교 기도')title='일일공부';
      def.groups[key].title=title;
      if(FLEX_GROUPS.includes(key)){
        if(Array.isArray(g.articles) && g.articles.length)def.groups[key].articles=g.articles.slice(0,MAX_FLEX_ARTICLES).map((a,i)=>({title:String(a?.title??`${i+1}번`).slice(0,150),body:String(a?.body??'').slice(0,200000)}));
        continue;
      }
      const target=def.groups[key].articles;
      for(let i=0;i<target.length;i++)if(g.articles?.[i]){
        target[i].title=String(g.articles[i].title??target[i].title).slice(0,150);
        target[i].body=String(g.articles[i].body??target[i].body).slice(0,200000);
      }
    }
    // 이전 14번은 새 화면에서 사용하지 않지만 덮어쓰거나 잃어버리지 않습니다.
    const old14=incoming.unusedOldArticle14 || incoming.groups?.fixed?.articles?.[13];
    if(old14 && typeof old14==='object')def.unusedOldArticle14={
      title:String(old14.title||'14번 글').slice(0,150),
      body:String(old14.body||'').slice(0,200000)
    };

    const r=incoming.rules||{};
    if(['restart','continuous'].includes(r.firstMode))def.rules.firstMode=r.firstMode;
    for(const k of ['firstAnchor','eightAnchor','fixedAnchor','thirdAnchor']){
      if(validDate(r[k]||''))def.rules[k]=r[k];
    }
    // 세 번째 모음이 새로 생겼다면 두 번째 모음과 기준일을 맞춰 시작합니다.
    if(!validDate(r.thirdAnchor||'') && validDate(r.eightAnchor||''))def.rules.thirdAnchor=r.eightAnchor;

    const inputAdj=incoming.adjustments||{};
    for(const k of ['extraDays','pauseDays','fixedPauseDays']){
      if(Array.isArray(inputAdj[k]))def.adjustments[k]=[...new Set(inputAdj[k].filter(validDate))].slice(0,3000).sort();
    }
    if(Array.isArray(incoming.roster))def.roster=cleanRoster(incoming.roster);
    // 결과에서 항상 맨 뒤에 보일 이름들
    def.rosterLast=Array.isArray(incoming.rosterLast)?cleanRoster(incoming.rosterLast).filter(n=>def.roster.some(r=>nameKey(r)===nameKey(n))):[];
    return def;
  }
  function loadLocal(){try{return normalise(JSON.parse(localStorage.getItem(KEY)));}catch(_){return defaultState();}}
  function saveLocal(){if(!storageAvailable)throw Error('브라우저가 로컬 저장을 막고 있어요. README에 적힌 로컬 서버 방식으로 열어 주세요.');localStorage.setItem(KEY,JSON.stringify(state));}
  // =============================================================
  // [5. 날짜 계산] 버튼은 1번만 적용되고 이후 순환에 누적 반영됨
  // =============================================================
  function groupLabel(k){
    const base={first:'특성',eight:'도 기도',third:'오영 기도',fixed:'일일공부',extra:'영보'};
    const labels={first:TEXT.firstLabel,eight:TEXT.secondLabel,third:TEXT.thirdLabel,fixed:TEXT.fourthLabel,extra:TEXT.fifthLabel};
    const custom=state.groups[k].title;
    return custom===base[k]+'' ? labels[k]+'' : custom;
  }
  function baseNumberFirst(date){
    const d=parseDate(date),slot=Math.min(5,Math.floor((d.getUTCDate()-1)/5));
    if(state.rules.firstMode==='restart')return slot%4+1;
    const ref=parseDate(state.rules.firstAnchor);
    const months=(d.getUTCFullYear()-ref.getUTCFullYear())*12+d.getUTCMonth()-ref.getUTCMonth();
    const anchorSlot=Math.min(5,Math.floor((ref.getUTCDate()-1)/5));
    return mod(months*6+slot-anchorSlot,4)+1;
  }
  

  // 기준일 이후 오늘 전까지 +1(eight) / 하루 정지(third)를 누른 횟수
  function changesBefore(kind,date){
    const entries=kind==='eight'?state.adjustments.extraDays:state.adjustments.pauseDays;
    const anchor=kind==='eight'?state.rules.eightAnchor:state.rules.thirdAnchor;
    return entries.filter(d=>d>=anchor && d<date).length;
  }
  function adjustedOn(kind,date){
    const field=kind==='eight'?'extraDays':kind==='third'?'pauseDays':'fixedPauseDays';
    return (state.adjustments[field]||[]).includes(date);
  }
  function todayArticles(group,date){
    let numbers=[];
    if(group==='first')numbers=[baseNumberFirst(date)];
    else if(group==='eight'){
      // +1을 누른 날에는 현재 글과 다음 글을 표시합니다.
      // 그 다음 날부터 앞으로 한 칸 앞당긴 상태가 유지됩니다.
      const current=mod(dayDiff(date,state.rules.eightAnchor)+changesBefore('eight',date),8)+1;
      numbers=adjustedOn('eight',date)?[current,(current%8)+1]:[current];
    }else if(group==='third'){
      // 정지한 오늘은 같은 글을 표시하되, 내일도 같은 글이 나오도록
      // 다음 날부터 누적 진행 횟수를 1회 차감합니다.
      const current=mod(dayDiff(date,state.rules.thirdAnchor)-changesBefore('third',date),8)+1;
      numbers=[current];
    }else if(group==='fixed'){
      // 네 번째 모음: 기준일(fixedAnchor)에 2번 글. 토요일은 진행하지 않고,
      // 직접 하루 정지한 날도 진행 횟수에서 뺍니다. 3개 글마다 1번 글이 끼어듭니다.
      const anchor=state.rules.fixedAnchor;
      const forward=date>=anchor;
      const start=forward?anchor:date;
      const end=forward?date:anchor;
      let days=0;
      for(let d=addDays(start,1);d<=end;d=addDays(d,1)){
        if(parseDate(d).getUTCDay()!==6)days++;
      }
      if(!forward)days=-days;
      const pauses=state.adjustments.fixedPauseDays||[];
      const paused=pauses.filter(d=>parseDate(d).getUTCDay()!==6 && (forward?(d>=anchor && d<date):(d>=date && d<anchor))).length;
      const adjustedDays=days-(forward?paused:-paused);
      const sequence=[2,3,4,1, 5,6,7,1, 8,9,10,1, 11,12,13,1];
      numbers=[sequence[mod(adjustedDays,sequence.length)]];
    }

    const count=state.groups[group].articles.length;
    return numbers.filter(n=>Number.isInteger(n)&&n>=1&&n<=count).map(n=>({n,...state.groups[group].articles[n-1]}));
  }
  function rangeDays(date){const d=parseDate(date),start=Math.min(5,Math.floor((d.getUTCDate()-1)/5))*5+1;const end=start===26?monthDays(d.getUTCFullYear(),d.getUTCMonth()+1):start+4;return `${start}~${end}일`;}
  const GROUP_DESC={first:'매월 1·6·11·16·21·26일에 바뀌어요'};
  function iconButton(key,action,label,extra=''){return `<button type="button" class="icon-btn" data-action="${action}" aria-label="${e(label)}" title="${e(label)}" ${extra}>${svg(key)}</button>`;}
  function logo(){return `<a class="identity" href="#/" aria-label="처음으로"><span class="mark">${svg('spark','sm')}</span><span>${e(TEXT.brand)}</span></a>`;}
  // 6-A. 공통 상단 영역과 메인 타일 화면
  function shell(content,extraClass=''){
    const head=`<div class="shell-top">${logo()}<div class="top-right">${iconButton('settings','admin','관리자 설정')}</div></div>`;
    return `<main class="app ${extraClass}">${head}${content}</main>`;
  }
  // =============================================================
  // [할 사람 찾기] 붙여 넣은 글에 명단의 이름이 없으면 '할 사람'으로 띄웁니다.
  // 이름 뒤에 다른 말이 붙어 있어도 괜찮고, 띄어쓰기·한자 성(金/김 등)이 달라도 같은 사람으로 봅니다.
  // =============================================================
  const HANJA_SURNAME={'金':'김','李':'이','朴':'박','崔':'최','鄭':'정','姜':'강','趙':'조','尹':'윤','張':'장','林':'임','任':'임','韓':'한','吳':'오','申':'신','愼':'신','徐':'서','權':'권','黃':'황','宋':'송','柳':'유','劉':'유','兪':'유','洪':'홍','全':'전','田':'전','高':'고','文':'문','孫':'손','梁':'양','楊':'양','白':'백','許':'허','南':'남','沈':'심','盧':'노','魯':'노','河':'하','郭':'곽','成':'성','車':'차','朱':'주','周':'주','禹':'우','具':'구','羅':'나','閔':'민','陳':'진','池':'지','嚴':'엄','蔡':'채','元':'원','千':'천','方':'방','孔':'공','康':'강','玄':'현','咸':'함','卞':'변','邊':'변','廉':'염','呂':'여','秋':'추','都':'도','蘇':'소','石':'석','宣':'선','薛':'설','馬':'마','吉':'길','延':'연','魏':'위','表':'표','明':'명','奇':'기','王':'왕','琴':'금','玉':'옥','陸':'육','孟':'맹','卓':'탁','鞠':'국','殷':'은','龍':'용','慶':'경'};
  function nameKey(t){return String(t||'').replace(/[\u3400-\u9fff]/g,c=>HANJA_SURNAME[c]||c).replace(/\s+/g,'');}
  function cleanRoster(list){
    const seen=new Set(),out=[];
    for(const raw of list||[]){const n=String(raw).replace(/\s+/g,' ').trim().slice(0,20);const k=nameKey(n);if(n&&!seen.has(k)){seen.add(k);out.push(n);}}
    return out.slice(0,300);
  }
  let finderText='',finderResult=null; // null = 아직 결과보기 안 누름
  function findTodo(text){
    const hay=nameKey(text);
    const last=(state.rosterLast||[]).map(nameKey);
    const todo=(state.roster||[]).filter(n=>!hay.includes(nameKey(n)));
    // '맨 뒤' 표시한 이름은 다른 사람들 뒤에, 표시한 순서대로
    return [...todo.filter(n=>!last.includes(nameKey(n))),...last.map(k=>todo.find(n=>nameKey(n)===k)).filter(Boolean)];
  }
  function finderResultHtml(){
    if(finderResult===null)return '';
    if(!finderResult.length)return `<section class="finder-result done"><h2>모두 완료했어요</h2></section>`;
    return `<section class="finder-result"><h2>할 사람 <span>${finderResult.length}명</span></h2><div class="finder-names">${finderResult.map(n=>`<span class="finder-name">${e(n)}</span>`).join('')}</div></section>`;
  }
  function finderPage(){
    const t=state.links.find(l=>l.kind==='finder');
    return `<main class="app app-read"><div class="read-top"><button class="back-icon" type="button" data-action="home" aria-label="처음으로">${svg('chevl')}</button><h1>${e(t?.name||'할 사람 찾기')}</h1></div><div class="read-container finder"><div class="field"><textarea id="finder-text" class="textarea finder-text" placeholder="이곳에 붙여 넣으세요" aria-label="이곳에 붙여 넣으세요">${e(finderText)}</textarea></div><div class="finder-actions"><button type="button" class="secondary-btn" data-action="finder-clear">지우기</button><button type="button" class="primary-btn" data-action="finder-run">결과보기</button></div><div id="finder-result">${finderResultHtml()}</div>${(state.roster||[]).length?'':'<p class="hint">명단이 비어 있어요. 관리자 → 명단에서 이름을 넣어 주세요.</p>'}</div></main>`;
  }
  function rosterAdmin(){
    const list=state.roster||[];
    const last=(state.rosterLast||[]).map(nameKey);
    const rows=list.map((n,i)=>{const on=last.includes(nameKey(n));return `<div class="roster-row"><span>${e(n)}</span><div class="roster-btns"><button type="button" class="last-btn ${on?'on':''}" data-action="roster-last" data-idx="${i}" aria-pressed="${on}" title="결과에서 항상 맨 뒤에 보이기">맨 뒤</button><button type="button" class="remove-btn" data-action="roster-remove" data-idx="${i}" aria-label="${e(n)} 빼기">${svg('close','xs')}</button></div></div>`;}).join('');
    return `<div class="admin-panel"><h2 class="panel-title">할 사람 찾기 명단 · ${list.length}명</h2><p class="panel-sub">붙여 넣은 글에 이 명단의 이름이 없으면 '할 사람'으로 나와요. '맨 뒤'를 켠 사람은 결과에서 항상 맨 뒤에 보여요.</p><form id="roster-form" class="roster-add" novalidate><input id="roster-name" class="input" maxlength="20" placeholder="이름 추가" aria-label="추가할 이름" autocomplete="off"><button type="submit" class="secondary-btn">추가</button></form><div class="roster-list">${rows||'<p class="hint">아직 명단이 없어요.</p>'}</div><div class="savebar"><button class="primary-btn" data-action="save-roster">${svg('check','sm')} 명단 저장</button></div></div>`;
  }
  // 구글 시트·문서·슬라이드: PC에서는 편집 화면, 폰에서는 보기 화면으로 열기 (링크마다 켜고 끄기)
  const GOOGLE_DOC=/^https:\/\/docs\.google\.com\/(spreadsheets|document|presentation)\/d\/([\w-]+)/;
  function isGoogleDoc(url){return GOOGLE_DOC.test(url||'');}
  function isPhone(){return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && innerWidth<900);}
  function googleDocUrl(url,mode){
    const m=(url||'').match(GOOGLE_DOC);if(!m)return url;
    let u;try{u=new URL(url);}catch(_){return url;}
    u.pathname=`/${m[1]}/d/${m[2]}/${mode}`;
    return u.toString();
  }
  function linkHref(l){
    const url=validUrl(l.url);
    if(!url || !l.mobileView || !isGoogleDoc(url))return url;
    return googleDocUrl(url,isPhone()?'preview':'edit');
  }
  function home(){
    const tiles=state.links.map((l,i)=>{
      if(l.kind==='finder')return `<a class="tile" href="#/finder" aria-label="${e(l.name)} 열기"><span class="tile-head">${tileIcon(l,'lg')}${svg('right','sm')}</span><span class="tile-title">${e(l.name)}</span></a>`;
      if(l.kind==='inbox'){
        if(!isAdmin())return '';
        const count=savedState==='ready'?savedLinks.length:'';
        return `<a class="tile tile-inbox" href="#/saved" aria-label="${e(l.name)} 보관함 열기"><span class="tile-head">${tileIcon(l,'lg')}<span class="tile-count">${count}</span></span><span class="tile-title">${e(l.name)}</span></a>`;
      }
      const tileInner=`<span class="tile-head">${tileIcon(l,'lg')}${svg('up','sm')}</span><span class="tile-title">${e(l.name)}</span>`;
      const cleanUrl=linkHref(l);
      return cleanUrl?`<a class="tile" href="${e(cleanUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${e(l.name)} 새 창으로 열기">${tileInner}</a>`:`<button class="tile" type="button" data-action="missing-link" data-idx="${i}" aria-label="${e(l.name)} 연결 주소 등록 안내">${tileInner}</button>`;
    }).join('');
    const feature=`<div class="feature-zone"><button class="feature-card" type="button" data-action="read"><span class="feature-icon">${tileIcon({icon:state.featureIcon,image:state.featureImage},'lg')}</span><span class="feature-title">${e(TEXT.libraryTile)}</span>${svg('right','sm')}</button></div>`;
    return shell(`<section class="hero"><h1>${e(TEXT.mainTitle)}</h1><p class="subtitle">${e(TEXT.mainSubtitle)}</p></section><div class="tiles">${tiles}</div>${feature}`,'app-home');
  }
  // =============================================================
  // [6. 화면 구성 (HTML)] 아래에서 페이지/카드의 배치를 생성합니다.
  // 글자만 바꿀 때는 여기보다 맨 위 [1. 화면 문구]를 수정하세요.
  // =============================================================
  // 6-B. 메모장 참고: 오늘(특성만) / 전체(모음별 + 검색)
  function todayView(){
    const date=selectedDate,isToday=date===koreanToday();
    const nav=`<div class="date-bar"><button type="button" class="date-step" data-action="day-prev" aria-label="전날">${svg('chevl','sm')}</button><button type="button" class="date-label" data-action="day-reset" aria-label="오늘로 돌아가기"><strong>${e(fmtDate(date))}</strong><small>${isToday?'오늘':'누르면 오늘로'}</small></button><button type="button" class="date-step" data-action="day-next" aria-label="다음날">${svg('chevr','sm')}</button></div>`;
    const arts=todayArticles('first',date);
    const pill=arts.length?`${arts[0].n}번 · ${rangeDays(date)}`:rangeDays(date);
    const body=arts.map(a=>`<div class="body-text">${e(a.body)}</div>`).join('')||'<div class="empty">이 날짜에 표시할 글이 없습니다.</div>';
    return nav+`<section class="article-card"><div class="card-head"><h2>${e(groupLabel('first'))}</h2><span class="pill">${e(pill)}</span></div>${body}</section>`;
  }
  function allView(){
    return `<label class="search-box">${svg('search','sm')}<input id="article-search" type="search" value="${e(searchQuery)}" placeholder="${e(TEXT.searchPlaceholder)}" aria-label="${e(TEXT.searchPlaceholder)}" autocomplete="off"></label><div id="all-results">${allResults()}</div>`;
  }
  function allResults(){return searchQuery.trim()?searchResults():groupList();}
  function groupList(){
    const chips=GROUP_ORDER.map(k=>`<button type="button" class="chip ${allFilter===k?'active':''}" data-action="filter" data-value="${k}" aria-pressed="${allFilter===k}">${e(groupLabel(k))}</button>`).join('');
    const today=allFilter==='first'?todayArticles('first',koreanToday()).map(a=>a.n):[];
    const items=state.groups[allFilter].articles.map((a,i)=>{
      const on=today.includes(i+1);
      return `<section class="all-article ${on?'is-today':''}" id="art-${allFilter}-${i+1}"><div class="article-meta"><span class="article-number">${i+1}번</span>${on?'<span class="today-badge">오늘</span>':''}</div><div class="body-text">${e(a.body)}</div></section>`;
    }).join('');
    return `<div class="chip-row">${chips}</div>${GROUP_DESC[allFilter]?`<div class="all-desc">${e(GROUP_DESC[allFilter])}</div>`:''}<div class="all-items">${items}</div>`;
  }
  // 띄어쓰기를 무시하고 찾습니다. 예: '은혜로' 검색 시 '은혜 로'도 찾음
  function searchPattern(q){
    const chars=[...q.replace(/\s+/g,'')].map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    return chars.length?new RegExp(chars.join('\\s*'),'gi'):null;
  }
  function highlight(text,re){
    let out='',last=0;re.lastIndex=0;let m;
    while((m=re.exec(text))){if(!m[0].length){re.lastIndex++;continue;}out+=e(text.slice(last,m.index))+'<mark>'+e(m[0])+'</mark>';last=m.index+m[0].length;}
    return out+e(text.slice(last));
  }
  // 검색어가 들어간 글을 전문 그대로 모두 펼쳐 보여 주고, 찾은 낱말은 전부 형광 표시합니다.
  function searchResults(){
    const re=searchPattern(searchQuery);
    if(!re)return '';
    const found=[];
    for(const k of GROUP_ORDER)state.groups[k].articles.forEach((a,i)=>{
      re.lastIndex=0;
      if(re.test(a.body||''))found.push({k,n:i+1,body:a.body});
    });
    if(!found.length)return '<div class="empty">찾은 글이 없어요.</div>';
    return `<div class="search-list">${found.map(f=>`<section class="search-item"><div class="article-meta"><span class="group-tag">${e(groupLabel(f.k))}</span><span class="article-number">${f.n}번</span></div><div class="body-text">${highlight(f.body,searchPattern(searchQuery))}</div></section>`).join('')}</div>`;
  }
  function readPage(){
    return `<main class="app app-read app-memo"><div class="read-top"><button class="back-icon" type="button" data-action="home" aria-label="처음으로">${svg('chevl')}</button><h1>${e(TEXT.libraryTitle)}</h1></div><div class="read-container"><div class="seg" role="tablist"><button type="button" role="tab" aria-selected="${activeReadTab==='today'}" class="${activeReadTab==='today'?'active':''}" data-action="read-tab" data-value="today">${e(TEXT.todayTab)}</button><button type="button" role="tab" aria-selected="${activeReadTab==='all'}" class="${activeReadTab==='all'?'active':''}" data-action="read-tab" data-value="all">${e(TEXT.allTab)}</button></div>${activeReadTab==='today'?todayView():allView()}</div></main>`;
  }
  // 6-C. 관리자 화면 (링크 · 글 · 규칙)
  function adminNav(){
    const items=[['links','링크 관리'],['articles','글 관리'],['rules','날짜 규칙'],['roster','명단']];
    return `<div class="admin-tabs" role="tablist">${items.map(([k,label])=>`<button class="${adminTab===k?'active':''}" data-action="admin-tab" data-value="${k}">${label}</button>`).join('')}</div>`;
  }
  const input = (id,value,type='text',extra='') => `<input id="${id}" class="input" type="${type}" value="${e(value)}" ${extra}>`;
  function iconPicker(){
    const link=iconEditing===-2?{name:TEXT.libraryTile,icon:state.featureIcon,image:state.featureImage}:state.links[iconEditing];if(!link)return '';
    const choices=ICON_OPTIONS.map(([key,label])=>`<button class="icon-choice ${!link.image && link.icon===key?'selected':''}" type="button" data-action="icon-choose" data-value="${key}" aria-label="${e(label)} 아이콘" title="${e(label)}" aria-pressed="${!link.image&&link.icon===key}">${svg(key,'lg')}</button>`).join('');
    return `<section class="icon-picker" aria-label="타일 아이콘 설정"><div class="icon-picker-head"><div class="icon-picker-title"><span class="icon-preview-large">${tileIcon(link)}</span><div><h3>${e(link.name)} 타일 아이콘</h3><p>기본 아이콘을 고르거나 내 이미지를 올려주세요.</p></div></div>${iconButton('close','icon-close','닫기')}</div>
      <div class="icon-grid">${choices}</div>
      <div class="icon-upload-row"><label for="tile-icon-file" class="upload-label">${svg('image','sm')} 이미지 파일 선택</label><input id="tile-icon-file" type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" aria-label="타일 아이콘 이미지 업로드"><span class="hint">PNG · JPG · WEBP · SVG / 최대 2MB<br>타일에 맞게 자동 축소해 저장합니다.</span></div>
      ${link.image?`<button class="light-btn" type="button" data-action="icon-remove">${svg('trash','xs')} 업로드 이미지 제거</button>`:''}
      <p class="icon-picker-hint">아이콘을 고르면 미리보기가 바뀝니다. 적용하려면 아래의 <b>링크 저장</b>을 눌러주세요.</p></section>`;
  }
  function linkAdmin(){
    const rows=state.links.map((link,i)=>`<div class="admin-link-row" data-link-row="${i}"><button type="button" class="drag-handle" data-drag-handle="${i}" aria-label="${e(link.name)} 순서 옮기기 (위아래 화살표 키로도 이동)" title="끌어서 순서 바꾸기">${svg('grip','sm')}</button><button type="button" class="link-icon-trigger ${iconEditing===i?'is-active':''}" data-action="icon-open" data-idx="${i}" aria-label="${e(link.name)} 아이콘 변경" title="아이콘 변경">${tileIcon(link,'sm')}</button><input class="input" data-kind="name" value="${e(link.name)}" placeholder="표시할 이름" aria-label="링크 이름">${link.kind==='finder'?'<span class="link-url inbox-note">할 사람 찾기 · 명단은 명단 탭에서 고쳐요</span><div class="mini-actions"></div>':link.kind==='inbox'?'<span class="link-url inbox-note">링크 보관함 · 관리자에게만 보여요</span><div class="mini-actions"></div>':`<input class="input link-url" data-kind="url" value="${e(link.url)}" placeholder="https://..." aria-label="연결 주소">${isGoogleDoc(link.url)?`<label class="mobile-view-opt"><input type="checkbox" data-kind="mobile-view" ${link.mobileView?'checked':''}> 폰에서는 보기로 열기 <span>(PC는 편집)</span></label>`:''}<div class="mini-actions"><button type="button" data-action="link-delete" data-idx="${i}" title="삭제" aria-label="삭제">${svg('trash','xs')}</button></div>`}</div>`).join('');
    return `<div class="admin-panel"><h2 class="panel-title">바로가기 편집</h2><p class="panel-sub">왼쪽 손잡이를 잡고 끌어서 순서를 바꿔요. 아이콘 버튼을 누르면 다른 그림으로 바꿀 수 있어요.</p><div class="link-list">${rows||'<p class="hint">등록된 링크가 없습니다.</p>'}</div><div class="feature-icon-admin"><button type="button" class="link-icon-trigger ${iconEditing===-2?'is-active':''}" data-action="icon-feature" aria-label="메모장 참고 아이콘 변경" title="아이콘 변경">${tileIcon({icon:state.featureIcon,image:state.featureImage},'sm')}</button><div><strong>${e(TEXT.libraryTile)}</strong><span>첫 화면 맨 아래에 따로 표시되는 타일</span></div></div>${iconPicker()}<button class="secondary-btn" data-action="link-add">${svg('plus','sm')} 링크 추가</button><div class="savebar"><button class="primary-btn" data-action="save-links">${svg('check','sm')} 링크 저장</button></div><section class="rule-card bookmarklet-card"><h3>PC에서 '${e(inboxName())}'에 저장하기</h3><p>아래 버튼을 크롬 즐겨찾기 막대로 끌어다 놓으세요. 보던 페이지에서 그 즐겨찾기를 누르면 저장 화면이 열려요.</p><a class="bookmarklet" href="${e(bookmarklet())}" draggable="true" title="즐겨찾기 막대로 끌어다 놓기">${svg('bookmark','sm')} 모아둠에 저장</a></section></div>`;
  }
  function articleAdmin(){
    const grp=state.groups[editGroup];
    const obj=grp.articles[editNumber-1]||grp.articles[0];
    const flex=FLEX_GROUPS.includes(editGroup);
    const pills=grp.articles.map((a,i)=>`<button class="${editNumber===i+1?'active':''}" data-action="edit-number" data-value="${i+1}" aria-label="${i+1}번 글">${i+1}</button>`).join('')+(flex?`<button type="button" class="add-article" data-action="article-add" aria-label="글 추가">+ 글 추가</button>`:'');
    const switches=GROUP_ORDER.map(k=>`<button data-action="edit-group" data-value="${k}" class="${editGroup===k?'active':''}">${e(groupLabel(k))} · ${state.groups[k].articles.length}</button>`).join('');
    return `<div class="admin-panel"><h2 class="panel-title">내용 편집</h2><p class="panel-sub">모음과 글 번호를 선택한 뒤 원문만 수정할 수 있어요.</p><div class="group-switch">${switches}</div><div class="number-pills">${pills}</div><div class="field"><div class="article-label-row"><label for="article-body">${editNumber}번 글 내용</label>${flex&&grp.articles.length>1?`<button type="button" class="text-danger" data-action="article-delete">이 글 삭제</button>`:''}</div><textarea class="textarea" id="article-body" spellcheck="false" placeholder="여기에 원문을 붙여 넣으세요.">${e(obj.body)}</textarea></div><div class="savebar"><button class="primary-btn" data-action="save-article">${svg('check','sm')} 글 저장</button></div></div>`;
  }
  function ruleAdmin(){
    const r=state.rules;
    return `<div class="admin-panel"><h2 class="panel-title">글이 바뀌는 기준</h2><p class="panel-sub">오늘 탭에 나오는 특성의 기준과 모음 이름을 바꿀 수 있어요.</p>
      <section class="rule-card"><h3>${e(groupLabel('first'))} · 4말씀</h3><p>매월 1~5일, 6~10일, 11~15일, 16~20일, 21~25일, 26~말일. 31일은 마지막 글을 유지합니다.</p><div class="field"><label for="first-group-name">모음 이름</label>${input('first-group-name',groupLabel('first'))}</div><div class="field"><label for="first-mode">다음 달로 넘어갈 때</label><select id="first-mode" class="select"><option value="restart" ${r.firstMode==='restart'?'selected':''}>매달 1번 글부터 다시 시작</option><option value="continuous" ${r.firstMode==='continuous'?'selected':''}>다음 달에도 4개 글의 순서 이어가기</option></select></div><div class="field"><label for="first-anchor">이어가기 방식의 기준일</label>${input('first-anchor',r.firstAnchor,'date')}</div></section>
      <section class="rule-card"><h3>다른 모음 이름</h3><p>전체 탭에서 모음별로 보기만 하고, 날짜에 따라 바뀌지는 않아요.</p><div class="field"><label for="eight-group-name">두 번째 모음</label>${input('eight-group-name',groupLabel('eight'))}</div><div class="field"><label for="third-group-name">세 번째 모음</label>${input('third-group-name',groupLabel('third'))}</div><div class="field"><label for="fixed-group-name">네 번째 모음</label>${input('fixed-group-name',groupLabel('fixed'))}</div><div class="field"><label for="extra-group-name">다섯 번째 모음</label>${input('extra-group-name',groupLabel('extra'))}</div></section>
      <div class="savebar"><button class="primary-btn" data-action="save-rules">${svg('check','sm')} 저장</button></div></div>`;
  }
  function loginPage(message='방문자는 글을 볼 수 있지만, 글과 링크 수정은 지정된 관리자만 할 수 있습니다.'){
    return shell(`<button class="back" data-action="home">${svg('left','sm')} 처음으로</button><div class="login-box"><h2>관리자 로그인</h2><p>${e(message)}</p><form id="login-form"><div class="field"><label for="login-email">이메일</label><input required class="input" autocomplete="username" id="login-email" type="email" placeholder="이메일 주소"></div><div class="field"><label for="login-pass">비밀번호</label><input required class="input" autocomplete="current-password" id="login-pass" type="password" placeholder="비밀번호"></div><button type="submit" class="primary-btn" style="width:100%">로그인</button></form></div>`);
  }
  function adminPage(){
    if(remote && !session?.access_token)return loginPage();
    const content={links:linkAdmin,articles:articleAdmin,rules:ruleAdmin,roster:rosterAdmin}[adminTab]();
    return shell(`<button class="back" data-action="home">${svg('left','sm')} 처음으로</button><div class="admin-header"><h1>관리자 모드</h1><p class="hint">필요한 내용만 바꾸고 저장하면 됩니다.</p>${remote?`<button type="button" class="secondary-btn" data-action="logout">${svg('logout','xs')} 로그아웃</button>`:''}</div>${!remote?`<div class="notice"><strong>이 브라우저에서만 저장되는 시험용 모드</strong><br>${storageAvailable?'현재 편집 기능은 별도 로그인 없이 작동합니다. 공개 운영 전에 Supabase를 연결하면 로그인 관리자만 수정하고, 방문자는 읽기만 할 수 있습니다.':'지금은 브라우저가 저장을 차단했습니다. 파일을 로컬 웹서버로 실행하거나 Supabase를 연결해 주세요.'}</div>`:''}${adminNav()}${content}<div class="build-version">버전 ${e(APP_VERSION)}</div><div class="bottom-gap"></div>`);
  }
  function route(){const path=location.hash.replace(/^#\/?/,'').split('?')[0];return ['read','admin','saved','save','done','finder'].includes(path)?path:'home';}
  // 서버 응답을 기다리는 동안 임시/예시 타일을 먼저 렌더링하지 않습니다.
  let lastRoute='';
  function render(){
    // 할 사람 찾기에서 다른 화면으로 나가면 붙여 넣은 글과 결과를 지웁니다.
    if(lastRoute==='finder' && route()!=='finder'){finderText='';finderResult=null;}
    lastRoute=route();
    if(remote && initialLoad!=='ready'){
      ROOT.innerHTML=initialLoad==='error'
        ? `<main class="app"><section class="startup-screen" role="alert"><div class="startup-brand">${e(TEXT.brand)}</div><p class="startup-detail">저장된 내용을 불러오지 못했어요.<br>연결 상태를 확인한 뒤 다시 시도해 주세요.</p><button type="button" class="startup-retry" data-action="retry-load">다시 시도</button></section></main>`
        : `<main class="app"><section class="startup-screen is-loading" role="status"><div class="startup-brand">${e(TEXT.brand)}</div><span class="startup-spinner" aria-hidden="true"></span><p class="startup-detail">자료를 불러오는 중…</p></section></main>`;
      document.title=TEXT.mainTitle+' · '+TEXT.brand;
      return;
    }
    const r=route();
    ROOT.innerHTML=({read:readPage,admin:adminPage,saved:savedPage,save:savePage,done:donePage,finder:finderPage}[r]||home)();
    document.title=({read:TEXT.libraryTitle,admin:'관리자',saved:inboxName(),save:inboxName()+'에 저장',done:'저장했어요',finder:'할 사람 찾기'}[r]||TEXT.mainTitle)+' · '+TEXT.brand;
  }
  function nav(page){location.hash=page===''?'#/':'#/'+page;render();window.scrollTo({top:0,behavior:'instant'});}
  function toast(s){const node=document.getElementById('toast');node.textContent=s;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),3200);}
  function validUrl(u){try{const z=new URL(u);return ['https:','http:'].includes(z.protocol)?z.href:null;}catch(_){return null;}}
  function captureLinks(){state.links=[...ROOT.querySelectorAll('[data-link-row]')].map((r,i)=>({name:r.querySelector('[data-kind="name"]').value.trim()||'이름 없는 링크',url:r.querySelector('[data-kind="url"]')?.value.trim()||'',icon:state.links[i]?.icon||'folder',image:state.links[i]?.image||'',...(state.links[i]?.kind==='inbox'?{kind:'inbox'}:state.links[i]?.kind==='finder'?{kind:'finder'}:{}),...(r.querySelector('[data-kind="mobile-view"]')?.checked?{mobileView:true}:{})}));}
  function captureArticle(){
    const body=ROOT.querySelector('#article-body');
    if(!body)return;
    // 과거 제목 속성은 덮어쓰거나 삭제하지 않고, 사용자가 작성한 본문만 수정합니다.
    state.groups[editGroup].articles[editNumber-1].body=body.value;
  }
  function captureRules(){
    const v=id=>ROOT.querySelector('#'+id)?.value;
    if(!v('first-mode'))return;
    if(!validDate(v('first-anchor')))throw Error('올바른 기준 날짜를 입력해 주세요.');
    // 다른 모음의 예전 기준일은 저장 데이터 호환을 위해 그대로 둡니다(화면에서는 쓰지 않음).
    state.rules={...state.rules,firstMode:v('first-mode'),firstAnchor:v('first-anchor')};
    const fields={first:'first-group-name',eight:'eight-group-name',third:'third-group-name',fixed:'fixed-group-name',extra:'extra-group-name'};
    const defaults={first:TEXT.firstLabel,eight:TEXT.secondLabel,third:TEXT.thirdLabel,fixed:TEXT.fourthLabel,extra:TEXT.fifthLabel};
    for(const k of GROUP_ORDER)state.groups[k].title=v(fields[k]).trim()||defaults[k]+'';
  }
  function captureAdmin(){if(route()!=='admin')return;try{if(adminTab==='links')captureLinks();if(adminTab==='articles')captureArticle();if(adminTab==='rules')captureRules();}catch(_){}}

  // =============================================================
  // [7. Supabase 연결 / 저장 / 권한]
  // =============================================================
  // 로그인은 이 기기에 계속 유지합니다(로그아웃을 누르기 전까지).
  function saveSession(json){try{localStorage.setItem(SESSION_KEY,json);sessionStorage.removeItem(SESSION_KEY);}catch(_){}}
  function clearSession(){try{localStorage.removeItem(SESSION_KEY);sessionStorage.removeItem(SESSION_KEY);}catch(_){}}
  function loadSession(){try{return JSON.parse(localStorage.getItem(SESSION_KEY)||sessionStorage.getItem(SESSION_KEY)||'null');}catch(_){return null;}}
  async function api(path,method='GET',data=null,authenticated=false){
    const base=cfg.supabaseUrl.replace(/\/$/,'');
    const makeHeaders=()=>({'apikey':cfg.supabaseAnonKey,...(authenticated&&session?.access_token?{'Authorization':`Bearer ${session.access_token}`}:{}),'Content-Type':'application/json',...(method==='PATCH'?{'Prefer':'return=minimal'}:method==='POST'&&path.startsWith('/rest/v1/moadum_saved_links')?{'Prefer':'return=representation'}:{})});
    let rsp=await fetch(base+path,{method,headers:makeHeaders(),body:data===null?undefined:JSON.stringify(data)});
    if(rsp.status===401&&authenticated&&session?.refresh_token){
      const refresh=await fetch(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'apikey':cfg.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
      if(refresh.ok){session=await refresh.json();saveSession(JSON.stringify(session));rsp=await fetch(base+path,{method,headers:makeHeaders(),body:data===null?undefined:JSON.stringify(data)});}
      else{session=null;clearSession();throw Error('로그인이 만료됐어요. 다시 로그인해 주세요.');}
    }
    if(!rsp.ok){let detail='';try{detail=(await rsp.json()).message||'';}catch(_){}throw Error(detail||`서버 요청 실패 (${rsp.status})`);}
    if(rsp.status===204)return null;
    const text=await rsp.text();return text?JSON.parse(text):null;
  }
  async function loadRemote(){
    try{
      const result=await api('/rest/v1/app_state?select=content&id=eq.main');
      if(Array.isArray(result)&&result[0]?.content){
        state=normalise(result[0].content);
        remoteStatus='서버 연결됨';
        initialLoad='ready';
      }else{
        remoteStatus='초기 데이터 없음';
        initialLoad='error';
      }
    }catch(err){
      remoteStatus='연결 오류';
      initialLoad='error';
      console.warn('Supabase 초기 데이터 불러오기 실패:',err);
    }
    render();
  }
  async function persist(){
    if(!remote){
      try{saveLocal();lastSaveTime=Date.now();toast('이 브라우저에 저장했어요.');return true;}
      catch(err){toast(err.message||'저장 실패');return false;}
    }
    if(!session?.access_token){toast('관리자 로그인이 필요해요.');return false;}
    if(remoteStatus!=='서버 연결됨'){toast('서버 데이터를 불러온 뒤 저장해 주세요.');return false;}
    if(busy)return false;
    busy=true;
    try{
      await api('/rest/v1/app_state?id=eq.main','PATCH',{
        content:state,updated_at:new Date().toISOString()
      },true);
      lastSaveTime=Date.now();toast('저장했어요. 모든 방문자에게 적용됩니다.');return true;
    }catch(err){
      toast('저장에 실패했어요: '+err.message);console.warn(err);return false;
    }finally{busy=false;}
  }
  async function login(){const email=ROOT.querySelector('#login-email').value.trim(),password=ROOT.querySelector('#login-pass').value;
    try{
      const rsp=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+'/auth/v1/token?grant_type=password',{method:'POST',headers:{'apikey':cfg.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
      if(!rsp.ok)throw Error('이메일 또는 비밀번호를 확인해 주세요.');
      session=await rsp.json();
      const allowed=await api('/rest/v1/rpc/is_site_admin','POST',{},true);
      if(allowed!==true){session=null;throw Error('이 계정에는 수정 권한이 없습니다.');}
      saveSession(JSON.stringify(session));toast('관리자로 로그인했어요.');savedState='idle';render();void loadSaved();void runQuickSave();
    }catch(err){session=null;clearSession();toast(err.message);}
  }
  // =============================================================
  // [7-A. 나중에 볼 것] 관리자만 보는 링크 보관함
  // Supabase: moadum_saved_links 테이블 (관리자만 읽기/쓰기 가능)
  // 서버 연결이 없는 시험 모드에서는 이 브라우저에만 저장합니다.
  // =============================================================
  // 보관함 이름: 관리자 링크 관리에서 바꾼 타일 이름을 안쪽 화면에도 씁니다.
  function inboxName(){return state.links.find(l=>l.kind==='inbox')?.name||'나중에 볼 것';}
  const SAVED_LOCAL_KEY='moadum-saved-links-v1';
  let savedLinks=[];
  let savedState='idle'; // idle | loading | ready | error
  let savedQuery='';
  let savedMenu=null;     // ⋯ 메뉴가 열린 항목 id
  let savedTag='';        // 보관함에서 고른 태그 ('' = 전체, '\u0000none' = 태그 없음)
  const NO_TAG='\u0000none';
  function cleanTags(list){return [...new Set((list||[]).map(t=>String(t).replace(/^#+/,'').replace(/\s+/g,' ').trim().slice(0,30)).filter(Boolean))].slice(0,20);}
  function allTags(){
    const count=new Map();
    for(const x of savedLinks)for(const t of x.tags||[])count.set(t,(count.get(t)||0)+1);
    return [...count.keys()].sort((a,b)=>a.localeCompare(b,'ko'));
  }
  function askTagName(current=''){
    const name=prompt(current?'새 태그 이름':'새 태그 이름 (예: 다이소 추천템)',current);
    return name===null?null:cleanTags([name])[0]||null;
  }
  function tagChips(selected,action){
    const tags=[...new Set([...allTags(),...selected])].sort((a,b)=>a.localeCompare(b,'ko'));
    return `<div class="tag-picker">${tags.map(t=>`<button type="button" class="tag-chip ${selected.includes(t)?'on':''}" data-action="${action}" data-tag="${e(t)}" aria-pressed="${selected.includes(t)}">#${e(t)}</button>`).join('')}<button type="button" class="tag-chip new" data-action="${action}-new">+ 새 태그</button></div>`;
  }
  let draft=null;         // 저장 화면 입력값 {id,title,url,memo}
  function isAdmin(){return remote?!!session?.access_token:true;}
  function readLocalSaved(){try{const v=JSON.parse(localStorage.getItem(SAVED_LOCAL_KEY)||'[]');return Array.isArray(v)?v:[];}catch(_){return [];}}
  async function loadSaved(){
    if(!isAdmin())return;
    savedState='loading';
    try{
      savedLinks=remote?await api('/rest/v1/moadum_saved_links?select=*&order=created_at.desc&limit=2000','GET',null,true):readLocalSaved();
      savedState='ready';
    }catch(err){savedState='error';console.warn('보관함 불러오기 실패:',err);}
    if(['home','saved'].includes(route()))render();
  }
  async function writeSaved(item){
    let created=null;
    const row={title:item.title.slice(0,300),url:item.url.slice(0,2000),memo:item.memo.slice(0,2000)};
    if(Array.isArray(item.tags))row.tags=cleanTags(item.tags); // 태그를 넘긴 경우에만 바꿉니다
    if(remote){
      if(item.id)await api(`/rest/v1/moadum_saved_links?id=eq.${encodeURIComponent(item.id)}`,'PATCH',row,true);
      else{const made=await api('/rest/v1/moadum_saved_links','POST',row,true);created=Array.isArray(made)?made[0]:made;}
    }else{
      const list=readLocalSaved();
      if(item.id){const x=list.find(r=>r.id===item.id);if(x)Object.assign(x,row,{updated_at:new Date().toISOString()});}
      else{created={id:String(Date.now()),...row,created_at:new Date().toISOString()};list.unshift(created);}
      localStorage.setItem(SAVED_LOCAL_KEY,JSON.stringify(list));
    }
    void loadSaved();
    return created;
  }
  async function deleteSaved(id){
    if(remote)await api(`/rest/v1/moadum_saved_links?id=eq.${encodeURIComponent(id)}`,'DELETE',null,true);
    else localStorage.setItem(SAVED_LOCAL_KEY,JSON.stringify(readLocalSaved().filter(r=>r.id!==id)));
    await loadSaved();
  }
  // 공유로 들어온 글에서 주소와 제목을 나눕니다. (유튜브 등은 '제목 주소'를 한 줄로 보내요)
  function fromShare(params){
    let url=(params.get('url')||'').trim(),title=(params.get('title')||'').trim(),text=(params.get('text')||'').trim();
    const found=text.match(/https?:\/\/\S+/);
    if(!url && found)url=found[0];
    if(found)text=text.replace(found[0],'').trim();
    if(!title)title=text;
    // 제목 자리에 주소만 들어온 경우는 제목이 없는 것으로 봅니다.
    if(/^https?:\/\/\S+$/.test(title))title='';
    return {id:null,title:title.slice(0,300),url:cleanUrl(url).slice(0,2000),memo:''};
  }
  // 공유 주소 뒤에 붙는 추적용 꼬리(utm, fbclid, igsh 등)를 떼어 냅니다. 페이지는 똑같이 열려요.
  const TRACKING_PARAMS=/^(utm_[a-z_]+|fbclid|gclid|dclid|msclkid|igsh|igshid|si|feature|mibextid|_branch_match_id|mc_cid|mc_eid|ref_src|s|t)$/i;
  function cleanUrl(raw){
    let u;try{u=new URL(raw);}catch(_){return raw;}
    const host=u.hostname;
    for(const k of [...u.searchParams.keys()]){
      // s·t 같은 짧은 이름은 X(트위터) 공유 꼬리일 때만 지웁니다.
      if(/^(s|t)$/i.test(k) && !/(^|\.)(x|twitter)\.com$/.test(host))continue;
      if(TRACKING_PARAMS.test(k))u.searchParams.delete(k);
    }
    let out=u.toString();
    if(!u.search && out.endsWith('?'))out=out.slice(0,-1);
    return out;
  }
  // 제목이 없을 때 긴 주소 대신 보여 줄 짧은 이름
  function linkLabel(url){
    let u;try{u=new URL(url);}catch(_){return url||'제목 없음';}
    const host=u.hostname.replace(/^www\.|^m\./,''),path=u.pathname;
    if(/instagram\.com$/.test(host))return /\/reels?\//.test(path)?'인스타그램 릴스':/\/stories\//.test(path)?'인스타그램 스토리':'인스타그램 게시물';
    if(/youtube\.com$|youtu\.be$/.test(host))return /\/shorts\//.test(path)?'유튜브 쇼츠':'유튜브 영상';
    if(/threads\.(net|com)$/.test(host))return '스레드 게시물';
    if(/tiktok\.com$/.test(host))return '틱톡 영상';
    if(/smartstore\.naver\.com$/.test(host))return '스마트스토어 상품';
    if(/blog\.naver\.com$/.test(host))return '네이버 블로그 글';
    return host+' 링크';
  }
  // 주소만 있을 때 서버(Supabase 함수)에서 페이지 제목을 찾아 옵니다. 못 찾으면 ''.
  async function fetchTitle(url){
    if(!remote || !validUrl(url))return '';
    try{const r=await api('/functions/v1/moadum-link-title','POST',{url},true);return String(r?.title||'').slice(0,300);}
    catch(err){console.warn('제목 찾기 실패:',err);return '';}
  }
  // 저장한 뒤 제목이 비어 있으면 찾아서 채워 넣습니다.
  async function fillTitle(item){
    if(item.title || !item.id || !item.url)return '';
    const title=await fetchTitle(item.url);
    if(title){try{await writeSaved({id:item.id,title,url:item.url,memo:item.memo||''});}catch(err){console.warn(err);return '';}}
    return title;
  }
  function sourceName(url){
    let host='';try{host=new URL(url).hostname.replace(/^www\.|^m\./,'');}catch(_){return '';}
    const known=[[/youtube\.com|youtu\.be/,'유튜브'],[/instagram\.com/,'인스타'],[/smartstore\.naver\.com/,'스마트스토어'],[/blog\.naver\.com/,'블로그'],[/naver\.(com|me)/,'네이버'],[/coupang\.com/,'쿠팡'],[/tiktok\.com/,'틱톡'],[/threads\.(net|com)/,'스레드'],[/x\.com|twitter\.com/,'X'],[/facebook\.com/,'페이스북']];
    for(const [re,name] of known)if(re.test(host))return name;
    return host;
  }
  function savedDate(iso){
    const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
    const diff=dayDiff(koreanToday(),d);
    if(diff===0)return '오늘';if(diff===1)return '어제';
    const p=parseDate(d);return `${p.getUTCMonth()+1}.${p.getUTCDate()}`;
  }
  function savedFilter(){
    let list=savedLinks;
    if(savedTag===NO_TAG)list=list.filter(x=>!(x.tags||[]).length);
    else if(savedTag)list=list.filter(x=>(x.tags||[]).includes(savedTag));
    const re=searchPattern(savedQuery);
    if(!re)return list;
    return list.filter(x=>[x.title,x.memo,x.url,...(x.tags||[])].some(t=>{re.lastIndex=0;return re.test(t||'');}));
  }
  function savedTagBar(){
    const tags=allTags();
    if(!tags.length)return '';
    if(savedTag && savedTag!==NO_TAG && !tags.includes(savedTag))savedTag='';
    const hasUntagged=savedLinks.some(x=>!(x.tags||[]).length);
    const chip=(v,label)=>`<button type="button" class="filter-chip ${savedTag===v?'on':''}" data-action="saved-tag" data-tag="${e(v)}" aria-pressed="${savedTag===v}">${e(label)}</button>`;
    const manage=savedTag&&savedTag!==NO_TAG?`<div class="tag-manage"><strong>#${e(savedTag)}</strong><button type="button" class="text-link" data-action="tag-rename">이름 바꾸기</button><button type="button" class="text-link danger" data-action="tag-remove">태그 지우기</button></div>`:'';
    return `<div class="filter-row" role="group" aria-label="태그로 모아 보기">${chip('','전체')}${tags.map(t=>chip(t,'#'+t)).join('')}${hasUntagged?chip(NO_TAG,'태그 없음'):''}</div>${manage}`;
  }
  // 여러 항목의 태그를 한꺼번에 바꿀 때 (이름 바꾸기·지우기)
  async function retagAll(from,to){
    const targets=savedLinks.filter(x=>(x.tags||[]).includes(from));
    for(const x of targets){
      const tags=cleanTags((x.tags||[]).flatMap(t=>t===from?(to?[to]:[]):[t]));
      if(remote)await api(`/rest/v1/moadum_saved_links?id=eq.${encodeURIComponent(x.id)}`,'PATCH',{tags},true);
      else{const list=readLocalSaved();const y=list.find(r=>r.id===x.id);if(y)y.tags=tags;localStorage.setItem(SAVED_LOCAL_KEY,JSON.stringify(list));}
    }
    await loadSaved();
    return targets.length;
  }
  function savedItems(){
    if(savedState==='loading' && !savedLinks.length)return '<div class="empty">불러오는 중…</div>';
    if(savedState==='error')return '<div class="empty">보관함을 불러오지 못했어요. <button type="button" class="text-link" data-action="saved-retry">다시 시도</button></div>';
    const list=savedFilter();
    if(!savedLinks.length)return '<div class="empty">아직 저장한 링크가 없어요.</div>';
    if(!list.length)return '<div class="empty">찾은 링크가 없어요.</div>';
    const re=savedQuery.trim()?searchPattern(savedQuery):null;
    const mark=t=>re?highlight(t,re):e(t);
    return `<div class="saved-list-box">${list.map(x=>{
      const href=validUrl(x.url);const src=sourceName(x.url);
      const tags=(x.tags||[]).map(t=>`<span class="row-tag">#${mark(t)}</span>`).join(' ');
      const meta=[tags,src?e(src):'',e(savedDate(x.created_at))].filter(Boolean).join(' · ');
      const inner=`<span class="saved-title">${x.title?mark(x.title):e(linkLabel(x.url))}</span><span class="saved-meta">${meta}</span>`;
      const open=savedMenu===x.id;
      return `<div class="saved-row">${href?`<a class="saved-link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`:`<div class="saved-link">${inner}</div>`}<div class="saved-more"><button type="button" class="more-btn" data-action="saved-menu" data-id="${e(x.id)}" aria-label="수정·삭제 메뉴" aria-expanded="${open}">${svg('more')}</button>${open?`<div class="more-menu"><button type="button" data-action="saved-edit" data-id="${e(x.id)}">${svg('pen','xs')} 수정</button><button type="button" class="danger" data-action="saved-delete" data-id="${e(x.id)}">${svg('trash','xs')} 삭제</button></div>`:''}</div></div>`;
    }).join('')}</div>`;
  }
  function pageTop(title,backAction,backLabel,right=''){
    return `<div class="read-top"><button class="back-icon" type="button" data-action="${backAction}" aria-label="${e(backLabel)}">${svg(backAction==='save-cancel'?'close':'chevl')}</button><h1>${e(title)}</h1>${right?`<div class="read-top-right">${right}</div>`:''}</div>`;
  }
  function savedPage(){
    if(!isAdmin())return loginPage(`${inboxName()}은(는) 관리자만 볼 수 있어요.`);
    if(savedState==='idle')void loadSaved();
    return `<main class="app app-read">${pageTop(inboxName(),'home','처음으로',`<button type="button" class="add-btn" data-action="saved-add">${svg('plus','xs')} 직접 추가</button>`)}<div class="read-container"><label class="search-box">${svg('search','sm')}<input id="saved-search" type="search" value="${e(savedQuery)}" placeholder="제목·메모·주소로 찾기" aria-label="보관함 검색" autocomplete="off"></label><div id="saved-tags">${savedTagBar()}</div><div id="saved-results" class="saved-list">${savedItems()}</div></div></main>`;
  }
  function savePage(){
    if(!isAdmin())return loginPage('저장하려면 관리자로 로그인해 주세요. 한 번 로그인하면 이 기기에서는 계속 유지돼요.');
    const d=draft||{id:null,title:'',url:'',memo:''};
    return `<main class="app app-read">${pageTop(d.id?'저장한 링크 수정':inboxName()+'에 저장','save-cancel','닫기')}<form id="save-form" class="read-container save-form" novalidate><div class="field"><label for="sv-title">제목</label><input id="sv-title" class="input big" value="${e(d.title)}" maxlength="300" placeholder="무엇인지 알아볼 수 있게"></div><div class="field"><label for="sv-url">주소</label><input id="sv-url" class="input big" type="url" inputmode="url" value="${e(d.url)}" maxlength="2000" placeholder="https://..."></div><div class="field"><span class="field-label">태그 <span class="optional">(여러 개 가능)</span></span>${tagChips(d.tags||[],'draft-tag')}</div><div class="field"><label for="sv-memo">메모 <span class="optional">(선택)</span></label><textarea id="sv-memo" class="textarea memo" maxlength="2000" placeholder="왜 저장했는지 한 줄 적어 두면 나중에 찾기 쉬워요">${e(d.memo)}</textarea></div><button type="submit" class="primary-btn save-submit">${svg('check','sm')} 저장</button></form></main>`;
  }
  async function submitSave(){
    const v=id=>ROOT.querySelector('#'+id)?.value.trim()||'';
    const item={id:draft?.id||null,title:v('sv-title'),url:v('sv-url'),memo:v('sv-memo'),tags:draft?.tags||[]};
    if(!item.url && !item.title)return toast('제목이나 주소를 적어 주세요.');
    if(item.url && !validUrl(item.url)){
      if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(item.url))item.url='https://'+item.url;
      else return toast('주소는 https://로 시작해야 해요.');
    }
    if(item.url)item.url=cleanUrl(item.url);
    if(busy)return;busy=true;
    try{const made=await writeSaved(item);draft=null;toast(item.id?'수정했어요.':'저장했어요.');nav('saved');if(made&&!item.title)void fillTitle({...made});}
    catch(err){toast('저장하지 못했어요: '+err.message);}
    finally{busy=false;}
  }
  // 공유(폰)나 즐겨찾기 버튼(PC)으로 열리면 누르자마자 바로 저장합니다. 메모는 나중에 선택.
  let quick=null; // {title,url,status:'pending'|'saving'|'done'|'error',id,memo}
  async function runQuickSave(){
    if(!quick || !['pending','error'].includes(quick.status) || !isAdmin())return;
    quick.status='saving';if(route()==='done')render();
    try{
      const made=await writeSaved({id:null,title:quick.title,url:quick.url,memo:''});
      quick.id=made?.id||null;quick.status='done';
      if(!quick.title && quick.url){quick.finding=true;void fillTitle({id:quick.id,title:'',url:quick.url,memo:''}).then(t=>{if(!quick)return;quick.finding=false;if(t)quick.title=t;if(route()==='done')refreshDoneCard();});}
    }catch(err){quick.status='error';quick.error=err.message;console.warn(err);}
    if(route()==='done')render();
  }
  function donePage(){
    if(!quick)return savedPage();
    if(!isAdmin())return loginPage('로그인하면 바로 저장돼요. 한 번 로그인하면 이 기기에서는 계속 유지돼요.');
    const top=`<div class="read-top"><button class="back-icon" type="button" data-action="done-close" aria-label="닫기">${svg('close')}</button></div>`;
    if(quick.status!=='done'){
      const err=quick.status==='error';
      return `<main class="app app-read">${top}<section class="done-hero">${err?`<h1>저장하지 못했어요</h1><p class="hint">${e(quick.error||'연결 상태를 확인해 주세요.')}</p><button type="button" class="primary-btn" data-action="done-retry">다시 시도</button>`:`<span class="startup-spinner" aria-hidden="true"></span><h1>저장하는 중…</h1>`}</section></main>`;
    }
    const src=sourceName(quick.url);
    return `<main class="app app-read">${top}<div class="read-container done-wrap"><section class="done-hero"><span class="done-check">${svg('check','lg')}</span><h1>저장했어요</h1></section><section class="saved-item done-card"><div class="saved-link"><span class="saved-meta">${src?`<span class="group-tag">${e(src)}</span>`:''}오늘</span>${doneTitle()}</div></section><div class="field done-tags"><span class="field-label">태그 <span class="optional">(누르면 바로 붙어요)</span></span>${tagChips(quick.tags||[],'quick-tag')}</div><form id="memo-form" class="field done-memo" novalidate>${!quick.title&&!quick.finding?`<label for="done-title">제목 <span class="optional">(못 찾았어요. 적고 싶을 때만)</span></label><input id="done-title" class="input big" maxlength="300" placeholder="무엇인지 알아볼 수 있게">`:''}<label for="done-memo">메모 <span class="optional">(적고 싶을 때만)</span></label><textarea id="done-memo" class="textarea memo" maxlength="2000" placeholder="안 적어도 이미 저장됐어요">${e(quick.memo||'')}</textarea><button type="submit" class="secondary-btn done-memo-btn">저장</button></form><div class="done-actions"><button type="button" class="secondary-btn" data-action="done-list">보관함 보기</button><button type="button" class="primary-btn" data-action="done-close">닫기</button></div></div></main>`;
  }
  function doneTitle(){
    if(quick.finding)return `<span class="saved-title finding">제목 찾는 중…</span>`;
    return `<span class="saved-title">${e(quick.title||linkLabel(quick.url))}</span>`;
  }
  function refreshDoneCard(){
    // 메모를 적는 중일 수 있어서, 화면 전체가 아니라 필요한 부분만 바꿉니다.
    const memo=ROOT.querySelector('#done-memo')?.value,typed=ROOT.querySelector('#done-title')?.value;
    const focused=document.activeElement?.id;
    render();
    const box=ROOT.querySelector('#done-memo');if(box && memo!==undefined)box.value=memo;
    const t=ROOT.querySelector('#done-title');if(t && typed!==undefined)t.value=typed;
    if(focused)ROOT.querySelector('#'+focused)?.focus();
  }
  async function saveQuickMemo(){
    const memo=ROOT.querySelector('#done-memo')?.value.trim()||'';
    const typedTitle=ROOT.querySelector('#done-title')?.value.trim()||'';
    if(typedTitle)quick.title=typedTitle;
    if(!quick?.id)return toast('저장한 항목을 찾지 못했어요. 보관함에서 수정해 주세요.');
    if(busy)return;busy=true;
    try{await writeSaved({id:quick.id,title:quick.title,url:quick.url,memo});quick.memo=memo;toast('저장했어요.');if(typedTitle)render();}
    catch(err){toast('메모를 저장하지 못했어요: '+err.message);}
    finally{busy=false;}
  }
  function closeDone(){
    quick=null;
    try{window.close();}catch(_){}
    setTimeout(()=>{if(!window.closed)nav('');},150); // 창을 닫을 수 없으면 첫 화면으로
  }
  function bookmarklet(){
    const target=location.origin+location.pathname;
    return `javascript:(()=>{window.open(${JSON.stringify(target)}+'?url='+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title),'_blank')})()`;
  }
  // =============================================================
  // [8. 버튼 동작 및 이벤트]
  // =============================================================
  async function handleAction(el){
    const a=el.dataset.action,v=el.dataset.value,idx=Number(el.dataset.idx),g=el.dataset.group,n=Number(el.dataset.num);
    try{
      if(a==='retry-load'){
        if(!remote)return;
        initialLoad='loading';render();
        await loadRemote();return;
      }
      if(a==='home')return nav('');if(a==='read')return nav('read');if(a==='admin')return nav('admin');
      if(a==='missing-link')return toast('아직 주소가 등록되지 않았어요. 관리자에서 링크를 입력해 주세요.');
      if(a==='read-tab'){activeReadTab=v;render();return;}
      if(a==='day-prev'){selectedDate=addDays(selectedDate,-1);render();return;}
      if(a==='day-next'){selectedDate=addDays(selectedDate,1);render();return;}
      if(a==='day-reset'){selectedDate=koreanToday();render();return;}
      if(a==='finder-run'){
        finderText=ROOT.querySelector('#finder-text')?.value||'';
        finderResult=findTodo(finderText);
        const box=document.getElementById('finder-result');if(box){box.innerHTML=finderResultHtml();box.scrollIntoView({block:'nearest',behavior:'smooth'});}
        return;
      }
      if(a==='finder-clear'){finderText='';finderResult=null;render();ROOT.querySelector('#finder-text')?.focus();return;}
      if(a==='roster-remove'){const [gone]=state.roster.splice(Number(el.dataset.idx),1);state.rosterLast=(state.rosterLast||[]).filter(n=>nameKey(n)!==nameKey(gone));render();return;}
      if(a==='roster-last'){
        const n=state.roster[Number(el.dataset.idx)];if(!n)return;
        const k=nameKey(n);state.rosterLast=state.rosterLast||[];
        state.rosterLast=state.rosterLast.some(x=>nameKey(x)===k)?state.rosterLast.filter(x=>nameKey(x)!==k):[...state.rosterLast,n];
        render();return;
      }
      if(a==='save-roster'){const ok=await persist();if(ok)toast('명단을 저장했어요.');return;}
      if(a==='done-close'){closeDone();return;}
      if(a==='done-list'){quick=null;return nav('saved');}
      if(a==='done-retry'){await runQuickSave();return;}
      if(a==='draft-tag'||a==='draft-tag-new'){
        if(!draft)draft={id:null,title:'',url:'',memo:'',tags:[]};
        const v2=id=>ROOT.querySelector('#'+id)?.value??'';
        Object.assign(draft,{title:v2('sv-title'),url:v2('sv-url'),memo:v2('sv-memo')}); // 적던 내용 지키기
        const tag=a==='draft-tag'?el.dataset.tag:askTagName();
        if(!tag)return;
        draft.tags=draft.tags||[];
        draft.tags=draft.tags.includes(tag)&&a==='draft-tag'?draft.tags.filter(t=>t!==tag):cleanTags([...draft.tags,tag]);
        render();return;
      }
      if(a==='quick-tag'||a==='quick-tag-new'){
        if(!quick)return;
        const tag=a==='quick-tag'?el.dataset.tag:askTagName();
        if(!tag)return;
        const before=[...(quick.tags||[])];
        quick.tags=before.includes(tag)&&a==='quick-tag'?before.filter(t=>t!==tag):cleanTags([...before,tag]);
        refreshDoneCard();
        if(quick.id){
          try{
            if(remote)await api(`/rest/v1/moadum_saved_links?id=eq.${encodeURIComponent(quick.id)}`,'PATCH',{tags:quick.tags},true);
            else{const list=readLocalSaved();const y=list.find(r=>r.id===quick.id);if(y)y.tags=quick.tags;localStorage.setItem(SAVED_LOCAL_KEY,JSON.stringify(list));}
            void loadSaved();
          }catch(err){quick.tags=before;refreshDoneCard();toast('태그를 붙이지 못했어요: '+err.message);}
        }
        return;
      }
      if(a==='saved-tag'){savedTag=el.dataset.tag||'';savedMenu=null;render();return;}
      if(a==='tag-rename'){
        const to=askTagName(savedTag);if(!to||to===savedTag)return;
        const n=await retagAll(savedTag,to);savedTag=to;render();toast(`태그 이름을 바꿨어요 (${n}개).`);return;
      }
      if(a==='tag-remove'){
        if(!confirm(`#${savedTag} 태그를 지울까요? 링크는 그대로 남고 태그만 빠져요.`))return;
        const n=await retagAll(savedTag,'');savedTag='';render();toast(`태그를 지웠어요 (${n}개에서 뺐어요).`);return;
      }
      if(a==='saved-add'){draft={id:null,title:'',url:'',memo:'',tags:savedTag&&savedTag!==NO_TAG?[savedTag]:[]};savedMenu=null;return nav('save');}
      if(a==='save-cancel'){draft=null;return nav(isAdmin()?'saved':'');}
      if(a==='saved-retry'){await loadSaved();return;}
      if(a==='saved-menu'){const id=el.dataset.id;savedMenu=savedMenu===id?null:id;const box=document.getElementById('saved-results');if(box)box.innerHTML=savedItems();return;}
      if(a==='saved-edit'){const x=savedLinks.find(r=>r.id===el.dataset.id);if(!x)return;draft={id:x.id,title:x.title||'',url:x.url||'',memo:x.memo||'',tags:[...(x.tags||[])]};savedMenu=null;return nav('save');}
      if(a==='saved-delete'){
        const x=savedLinks.find(r=>r.id===el.dataset.id);if(!x)return;
        if(!confirm(`'${x.title||x.url}'을(를) 삭제할까요? 되돌릴 수 없어요.`))return;
        savedMenu=null;await deleteSaved(x.id);toast('삭제했어요.');return;
      }
      if(a==='filter'){if(!GROUP_ORDER.includes(v))return;allFilter=v;render();return;}
      if(a==='admin-tab'){captureAdmin();adminTab=v;render();return;}
      if(a==='icon-open'){captureLinks();iconEditing=iconEditing===idx?-1:idx;render();return;}
      if(a==='icon-feature'){captureLinks();iconEditing=iconEditing===-2?-1:-2;render();return;}
      if(a==='icon-close'){iconEditing=-1;render();return;}
      if(a==='icon-choose'){
        if(iconEditing===-1 || !SYMBOLS[v])return;
        captureLinks();
        if(iconEditing===-2){state.featureIcon=v;state.featureImage='';}
        else if(state.links[iconEditing]){state.links[iconEditing].icon=v;state.links[iconEditing].image='';}
        render();return;
      }
      if(a==='icon-remove'){
        if(iconEditing===-1)return;
        captureLinks();
        if(iconEditing===-2)state.featureImage='';
        else if(state.links[iconEditing])state.links[iconEditing].image='';
        render();return;
      }
      if(a==='link-add'){captureLinks();if(state.links.length>=40)return toast('링크는 최대 40개까지 등록할 수 있어요.');state.links.push({name:'새 링크',url:'',icon:'folder',image:''});iconEditing=-1;render();return;}
      if(a==='link-delete'){captureLinks();state.links.splice(idx,1);iconEditing=-1;render();return;}
      if(a==='save-links'){captureLinks();if(state.links.some(l=>!l.kind&&l.url&&!validUrl(l.url)))return toast('링크 주소는 https:// 또는 http://로 시작해야 해요.');await persist();return;}
      if(a==='edit-group'){captureArticle();editGroup=v;editNumber=1;render();return;}
      if(a==='edit-number'){captureArticle();editNumber=Number(v);render();return;}
      if(a==='article-add'){
        if(!FLEX_GROUPS.includes(editGroup))return;
        captureArticle();
        const list=state.groups[editGroup].articles;
        if(list.length>=MAX_FLEX_ARTICLES)return toast(`글은 최대 ${MAX_FLEX_ARTICLES}개까지 넣을 수 있어요.`);
        list.push({title:`${list.length+1}번`,body:''});editNumber=list.length;render();
        ROOT.querySelector('#article-body')?.focus();
        toast('새 글 칸을 만들었어요. 내용을 넣고 글 저장을 눌러 주세요.');return;
      }
      if(a==='article-delete'){
        if(!FLEX_GROUPS.includes(editGroup))return;
        const list=state.groups[editGroup].articles;
        if(list.length<=1)return;
        if(!confirm(`${editNumber}번 글을 삭제할까요? 뒤의 글 번호가 하나씩 당겨져요.`))return;
        const at=editNumber-1,before=editNumber;
        const removed=list.splice(at,1);
        editNumber=Math.min(editNumber,list.length);
        const ok=await persist();
        if(!ok){list.splice(at,0,...removed);editNumber=before;}
        render();return;
      }
      if(a==='save-article'){captureArticle();await persist();render();return;}
      if(a==='save-rules'){captureRules();await persist();render();return;}
      if(a==='logout'){session=null;clearSession();savedLinks=[];savedState='idle';toast('로그아웃했어요.');render();return;}
    }catch(err){toast(err.message||'처리 중 오류가 발생했어요.');console.warn(err);}
  }
  ROOT.addEventListener('click',ev=>{
    if(ev.target.closest('.bookmarklet')){ev.preventDefault();toast('이 버튼은 즐겨찾기 막대로 끌어다 놓고 써요.');return;}
    const el=ev.target.closest('[data-action]');
    if(el){ev.preventDefault();void handleAction(el);return;}
    if(savedMenu && !ev.target.closest('.saved-more')){savedMenu=null;const box=document.getElementById('saved-results');if(box)box.innerHTML=savedItems();}
  });
  ROOT.addEventListener('change',async ev=>{
    if(ev.target.id!=='tile-icon-file')return;
    const file=ev.target.files?.[0];if(!file||iconEditing===-1)return;
    const targetIndex=iconEditing;
    captureLinks();
    ev.target.disabled=true;
    toast('이미지를 준비하고 있어요…');
    try{
      const imgData=await convertIconFile(file);
      if(targetIndex===-2)state.featureImage=imgData;
      else if(state.links[targetIndex])state.links[targetIndex].image=imgData;
      else return;
      iconEditing=targetIndex;
      render();toast('아이콘 미리보기가 변경됐어요. 링크 저장을 눌러주세요.');
    }catch(err){toast(err.message||'이미지를 처리할 수 없어요.');ev.target.disabled=false;ev.target.value='';}
  });
  ROOT.addEventListener('submit',ev=>{if(ev.target.id==='login-form'){ev.preventDefault();void login();}if(ev.target.id==='save-form'){ev.preventDefault();void submitSave();}if(ev.target.id==='memo-form'){ev.preventDefault();void saveQuickMemo();}if(ev.target.id==='roster-form'){ev.preventDefault();const box=ROOT.querySelector('#roster-name');const n=box?.value.trim();if(!n)return;const before=(state.roster||[]).length;state.roster=cleanRoster([...(state.roster||[]),n]);if(state.roster.length===before){toast('이미 명단에 있는 이름이에요.');return;}render();ROOT.querySelector('#roster-name')?.focus();}});
  // 검색: 입력창은 그대로 두고 결과 부분만 다시 그려서 입력이 끊기지 않게 합니다.
  ROOT.addEventListener('input',ev=>{
    if(ev.target.id==='saved-search'){
      savedQuery=ev.target.value.slice(0,100);savedMenu=null;
      const box=document.getElementById('saved-results');if(box)box.innerHTML=savedItems();return;
    }
    if(ev.target.id!=='article-search')return;
    searchQuery=ev.target.value.slice(0,100);
    const box=document.getElementById('all-results');if(box)box.innerHTML=allResults();
  });

  // =============================================================
  // [9. 링크 순서 바꾸기] 손잡이를 끌거나, 손잡이에서 ↑↓ 키
  // =============================================================
  function applyLinkOrder(order){
    state.links=order.map(i=>state.links[i]);
    iconEditing=-1;render();
  }
  ROOT.addEventListener('keydown',ev=>{
    const handle=ev.target.closest?.('[data-drag-handle]');
    if(!handle || !['ArrowUp','ArrowDown'].includes(ev.key))return;
    ev.preventDefault();
    captureLinks();
    const from=Number(handle.dataset.dragHandle),to=from+(ev.key==='ArrowUp'?-1:1);
    if(to<0||to>=state.links.length)return;
    const order=state.links.map((_,i)=>i);[order[from],order[to]]=[order[to],order[from]];
    applyLinkOrder(order);
    ROOT.querySelector(`[data-drag-handle="${to}"]`)?.focus();
  });
  let drag=null;
  ROOT.addEventListener('pointerdown',ev=>{
    const handle=ev.target.closest('[data-drag-handle]');
    if(!handle || (ev.pointerType==='mouse' && ev.button!==0))return;
    ev.preventDefault();
    captureLinks(); // 끌기 전에 입력 중인 이름·주소를 먼저 담아 둡니다.
    const row=handle.closest('[data-link-row]'),list=row.parentElement;
    drag={row,list,pointerId:ev.pointerId};
    row.classList.add('dragging');
  });
  window.addEventListener('pointermove',ev=>{
    if(!drag || ev.pointerId!==drag.pointerId)return;
    ev.preventDefault();
    const others=[...drag.list.querySelectorAll('[data-link-row]')].filter(r=>r!==drag.row);
    const before=others.find(r=>{const b=r.getBoundingClientRect();return ev.clientY<b.top+b.height/2;});
    if(before){if(drag.row.nextElementSibling!==before)drag.list.insertBefore(drag.row,before);}
    else if(drag.list.lastElementChild!==drag.row)drag.list.appendChild(drag.row);
  });
  function endDrag(ev){
    if(!drag || ev.pointerId!==drag.pointerId)return;
    const order=[...drag.list.querySelectorAll('[data-link-row]')].map(r=>Number(r.dataset.linkRow));
    drag.row.classList.remove('dragging');drag=null;
    if(order.some((v,i)=>v!==i))applyLinkOrder(order);
  }
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
  async function boot(){
    // 폰 공유(또는 PC 즐겨찾기 버튼)로 열렸으면 저장 화면으로 보냅니다.
    const params=new URLSearchParams(location.search);
    if(['url','text','title'].some(k=>params.get(k))){
      const got=fromShare(params);
      quick={title:got.title,url:got.url,status:'pending',id:null,memo:'',tags:[]};
      history.replaceState(null,'',location.pathname+'#/done');
    }
    // Supabase 연결 시에는 로컬 기본/예시 데이터를 먼저 표시하지 않습니다.
    state=remote?defaultState():loadLocal();
    if(remote){
      session=loadSession();
      render(); // 로딩 화면만 표시
      await loadRemote(); // 서버 데이터 수신 후에 실제 앱 화면을 한 번만 표시
      if(session?.access_token){void loadSaved();void runQuickSave();}
    }else{
      render(); // 서버 연결 없는 로컬 체험판은 기존처럼 즉시 표시
      void loadSaved();void runQuickSave();
    }
  }
  boot();
  // 개발 확인용: 날짜별로 표시할 글 번호 확인
  window.HubDebug={getState:()=>structuredClone(state),showFor:(date)=>Object.fromEntries(GROUP_ORDER.map(k=>[k,todayArticles(k,date).map(a=>a.n)])),getRemoteStatus:()=>remoteStatus};
})();
