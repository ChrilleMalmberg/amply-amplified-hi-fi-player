import { useEffect, useState, type ReactNode } from "react";
import { Library, Plug, Minimize2, Maximize2, Columns2, Link2, Unlink, MoveDiagonal2, X, Minus, Square, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { desktopBridge, type NativePanel, type NativeWindowState } from "@/lib/desktop-bridge";
import { MainWindow } from "./MainWindow";
import { PlaylistWindow } from "./PlaylistWindow";
import { EqualizerWindow } from "./EqualizerWindow";
import { PluginWindow } from "./PluginWindow";
import { LibraryWindow } from "./LibraryWindow";
import { IntroSplash } from "./IntroSplash";
import { MenuBar } from "./MenuBar";
import { WinampCommands } from "./WinampCommands";
import { useMusicLibrary } from "./use-music-library";
import { PlayerBroadcaster } from "./RemotePlayer";
import { usePlayer } from "./player-context";
import { savePlayerSkin } from "@/lib/player-skins";

import { UnifiedPlayer } from "./UnifiedPlayer";
import { WindowMenu } from "./WindowMenu";
import { usePlayerInterface, UNIFIED_SKINS, type PlayerInterface } from "@/lib/player-interface";
import { HomeAssistantPlayerBridge, HomeAssistantSettings } from "./HomeAssistant";
import { NavidromeSettings } from "./NavidromeSettings";

function NativeFrame({panel,title,children,controls}:{panel:NativePanel;title:string;children:ReactNode;controls?:ReactNode}) {
  const [state,setState]=useState<NativeWindowState>({detached:false,grouped:false});
  const [shaded,setShaded]=useState(false);
  const bridge=desktopBridge();
  useEffect(()=>bridge?.onWindowState(value=>{setState(value);setShaded(value.shaded ?? false);}),[bridge]);
  const gesture=(event:React.PointerEvent,action:"move"|"resize",axis:"both"|"x"|"y"="both")=>{
    if(event.button!==0 || event.detail>1)return;
    if(action==="move" && (event.target as HTMLElement).closest("button"))return;
    event.preventDefault();bridge?.gesture(action,axis);
  };
  const shade=()=>{setShaded(v=>!v);bridge?.control("shade");};
  return <div className="wa-window wa-native-window" data-wa-win={panel.id} data-grouped={state.grouped} data-shaded={shaded}>
    <div className="wa-titlebar" onPointerDown={e=>gesture(e,"move")} onDoubleClick={e=>{if(!(e.target as HTMLElement).closest("button"))bridge?.control("maximize");}}>
      <span className="wa-title-text">{title}</span><span className="wa-title-stripes"/><span className="wa-title-controls">{controls}
      <Button variant="retro" size="retro" className="wa-tbtn" title={state.detached?"Join snapped windows":"Detach window"} aria-label={`${state.detached?"Join":"Detach"} ${title}`} aria-pressed={!state.detached} onClick={()=>bridge?.control("detach",!state.detached)}>{state.detached?<Unlink/>:<Link2/>}</Button>
      <Button variant="retro" size="retro" className="wa-tbtn" aria-label={`Shade ${title}`} title="Collapse to title bar" onClick={shade}><ChevronUp/></Button>
      {panel.kind==="main" && <Button variant="retro" size="retro" className="wa-tbtn" aria-label="Minimize AmPly" title="Minimize app" onClick={()=>bridge?.control("minimize")}><Minus/></Button>}
      <Button variant="retro" size="retro" className="wa-tbtn" aria-label={`Maximize ${title}`} title={panel.kind==="main"?"Maximize player and snapped windows":"Maximize window"} onClick={()=>bridge?.control("maximize")}><Square/></Button>
      <Button variant="retro" size="retro" className="wa-tbtn" aria-label={`Close ${title}`} title={panel.kind==="main"?"Exit AmPly":"Close window"} onClick={()=>bridge?.control("close")}><X/></Button>
      </span>
    </div>
    {!shaded && <><div className="wa-window-content">{children}</div>
      <div className="wa-resize-edge wa-resize-right" onPointerDown={e=>gesture(e,"resize","x")}/><div className="wa-resize-edge wa-resize-bottom" onPointerDown={e=>gesture(e,"resize","y")}/>
      <Button variant="retro" size="retro" className="wa-resize-corner" aria-label={`Resize ${title}`} title={state.grouped?"Resize joined windows":"Resize window"} onPointerDown={e=>gesture(e,"resize")}><MoveDiagonal2/></Button>
    </>}
  </div>;
}
function NativeLibrary({panel}:{panel:NativePanel}) {
  const library=useMusicLibrary();
  return <LibraryWindow library={library} initialSource={panel.source} onNewWindow={source=>desktopBridge()?.control("open",`source:${source}`)}/>;
}
export function NativeDesktop({panel}:{panel:NativePanel}) {
  const [interfaceMode, setInterfaceMode] = usePlayerInterface();
  const switchInterface = (value: PlayerInterface) => { setInterfaceMode(value); desktopBridge()?.control("interface", value); };
  const p=usePlayer(); const [intro,setIntro]=useState(panel.kind==="main");
  const [skin,setSkin]=useState("silver");const [mode,setMode]=useState("large");
  const [menu,setMenu]=useState<{x:number;y:number}|null>(null);
  const [onTop,setOnTopS]=useState(false);
  const [windowState,setWindowState]=useState<NativeWindowState>({detached:false,grouped:false});
  useEffect(()=>{try{setOnTopS(localStorage.getItem("amply-ontop")==="1");}catch{/* default */}},[]);
  const setOnTop=(v:boolean)=>{setOnTopS(v);try{localStorage.setItem("amply-ontop",v?"1":"0");}catch{/* storage unavailable */}desktopBridge()?.control("ontop",v);};
  const bridge=desktopBridge();
  useEffect(()=>bridge?.onWindowState(setWindowState),[bridge]);
  useEffect(()=>{
    if(!menu)return;
    const close=()=>setMenu(null);
    const key=(event:KeyboardEvent)=>{if(event.key==="Escape")close();};
    window.addEventListener("blur",close);window.addEventListener("resize",close);window.addEventListener("keydown",key);
    return()=>{window.removeEventListener("blur",close);window.removeEventListener("resize",close);window.removeEventListener("keydown",key);};
  },[menu]);
  useEffect(()=>{
    const read=()=>{try{setSkin(JSON.parse(localStorage.getItem("wa-state")||"null")?.skin||"silver");}catch{/* default */}};
    read();window.addEventListener("storage",read);return()=>window.removeEventListener("storage",read);
  },[]);
  useEffect(()=>{
    const up=()=>bridge?.gesture("end");window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up);window.addEventListener("blur",up);
    return()=>{window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);window.removeEventListener("blur",up);};
  },[bridge]);
  const title=panel.kind==="main"?"AMPLY · HIFI PLAYER":panel.kind==="pl"?"PLAYLIST":panel.kind==="eq"?"EQUALIZER":panel.kind==="plugins"?"ADVANCED EQ · AUDIO PLUG-INS":panel.source?`SOURCE · ${panel.source}`:"MUSIC LIBRARY";
  const controls=panel.kind==="main"?<>
    <Button variant="retro" size="retro" className="wa-tbtn" title="Audio plug-ins" aria-label="Open plug-in settings" onClick={()=>bridge?.control("open","plugins")}><Plug/></Button>
    <Button variant="retro" size="retro" className="wa-tbtn" title="Music library" aria-label="Open music library" onClick={()=>bridge?.control("open","library")}><Library/></Button>
    <Button variant="retro" size="retro" className="wa-tbtn" title="Compact player" aria-label="Compact player" onClick={()=>{setMode("small");bridge?.control("compact");}}><Minimize2/></Button>
    <Button variant="retro" size="retro" className="wa-tbtn" title="Full player" aria-label="Full player" onClick={()=>{setMode("large");bridge?.control("full");}}><Maximize2/></Button>
    <Button variant="retro" size="retro" className="wa-tbtn" title="Arrange windows" aria-label="Arrange windows" onClick={()=>bridge?.control("arrange")}><Columns2/></Button>
  </>:undefined;
  const unified = panel.kind === "main" && interfaceMode === "unified";
  const displaySkin = unified && !UNIFIED_SKINS.some(s=>s===skin) ? "silver" : skin;
  return <div className={`wa-desktop wa-native-desktop ${unified ? "wa-unified" : ""}`} data-skin={displaySkin} data-mode={unified ? "large" : mode}
    onClick={()=>setMenu(null)} onContextMenu={event=>{
      if(intro || (event.target as HTMLElement).closest("input,textarea,select"))return;
      event.preventDefault();bridge?.gesture("end");
      setMenu({x:Math.max(0,Math.min(event.clientX,window.innerWidth-220)),y:Math.max(0,Math.min(event.clientY,window.innerHeight-190))});
    }}>
    {panel.kind==="main" && <PlayerBroadcaster/>}
    {panel.kind === "main" && <HomeAssistantSettings />}
    {panel.kind === "main" && <NavidromeSettings />}
    {panel.kind === "main" && !intro && <HomeAssistantPlayerBridge />}
    {!intro && !unified && <WinampCommands onTogglePL={()=>bridge?.control("toggle","pl")} onToggleEQ={()=>bridge?.control("toggle","eq")} onOpenLibrary={()=>bridge?.control("open","library")}/>}
    {intro?<IntroSplash onDone={()=>{p.ensureGraph();setIntro(false);bridge?.control("ready");}}/>:<NativeFrame panel={panel} title={title} controls={unified ? undefined : controls}>
      {unified ? <UnifiedPlayer skin={displaySkin} onSkin={candidate=>{savePlayerSkin(candidate,localStorage);setSkin(candidate);}} onInterface={switchInterface} onReset={()=>bridge?.control("arrange")} onExit={()=>bridge?.control("close")} /> : panel.kind==="main"?<>
        <MenuBar interfaceMode="classic" onInterface={switchInterface} skin={skin} onSkin={candidate=>{savePlayerSkin(candidate,localStorage);setSkin(candidate);}}
          onOpenLibrary={()=>bridge?.control("open","library")} onOpenPlugins={()=>bridge?.control("open","plugins")}
          onCompact={()=>{setMode("small");bridge?.control("compact");}} onFull={()=>{setMode("large");bridge?.control("full");}}
          onArrange={()=>bridge?.control("arrange")} onExit={()=>bridge?.control("close")}
          onTogglePL={()=>bridge?.control("toggle","pl")} onToggleEQ={()=>bridge?.control("toggle","eq")} onTop={{value:onTop,set:setOnTop}}/>
        <MainWindow onTogglePL={()=>bridge?.control("toggle","pl")} onToggleEQ={()=>bridge?.control("toggle","eq")}/>
      </>:panel.kind==="pl"?<PlaylistWindow/>:panel.kind==="eq"?<EqualizerWindow onAdvanced={()=>bridge?.control("open","plugins")}/>:panel.kind==="plugins"?<PluginWindow/>:<NativeLibrary panel={panel}/>}
    </NativeFrame>}
    {menu && <WindowMenu {...menu} onClose={()=>setMenu(null)} onMaximize={()=>bridge?.control("maximize")} onMinimize={()=>bridge?.control("minimize")} onReset={()=>bridge?.control("arrange")} onExit={()=>bridge?.control("close")} detached={windowState.detached} onDetach={()=>bridge?.control("detach",!windowState.detached)} />}

  </div>;
}