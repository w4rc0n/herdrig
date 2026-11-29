import * as kit from "gpui-kit";
const {div,svg}=kit;
import {h_flex,v_flex} from "gpui-base";
import {settings} from "herdr";
import {routeGraphColumns,graphColumnModel,graphHeadingTitle,graphHeadingWorkPath,graphWorkPath,graphWorkInk,nearestGraphSeat,isNarrowGraph} from "./rig-graph-layout.js";
import {GraphMotion,GRAPH_FADE_MS} from "./rig-graph-state.js";
import {GraphWorkProjection,WORK_PULSE,graphTasksByDestination,graphWorkForSeat,graphWorkPairTip} from "./rig-graph-work.js";
import {statusMarkElement,seatStatus,statusLook,counted,singleLineText} from "./rig-lib.js";
import {statusWord} from "./rig-words.js";
import {fitGraphZoom,graphWindowGeometry,normalizeGraphWindow,panGraphWindow,scaleGraphWindow,stepGraphZoom,zoomGraphWindow} from "./rig-graph-window.js";
import {dragStarted,graphSeatBlocks,landingSlot,moveGraphBlock,reconcileGraphOrder} from "./rig-graph-drag.js";

export const GRAPH_EDGE_LOOK={
  delegates_to:{width:1.5,color:"muted",head:"fill",word:"delegates"},
  escalates_to:{width:1.5,color:"muted",head:"fill",dashed:true,word:"escalates"},
  can_observe:{width:1,color:"dim",head:"open",dashed:true,word:"observes"},
  collaborates_with:{width:1,color:"dim",head:"dots",word:"collaborates"},
  spawned_by:{width:1,color:"muted",head:"fill",dashed:true,word:"spawned"},
  uses:{width:1,color:"dim",head:"open",dashed:true,word:"uses"},
};
const look=kind=>GRAPH_EDGE_LOOK[kind]??{width:1,color:"dim",head:"open",word:kind};
const placed=(x,y,w,h)=>div().absolute().left(x).top(y).w(w).h(h);
const direction=([ax,ay],[bx,by])=>by>ay?"down":by<ay?"up":bx>ax?"right":"left";
const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);

/** Square joints overlap by half a stroke; thin boxes keep the extra pixel required by GPUI. */
export function graphPathElements(points,kind,t,assets,override={}){
  if(points.length<2)return[];
  const style={...look(kind),...override},color=override.color??t[style.color],w=style.width,scale=style.scale??1;
  const pts=points.filter((p,i)=>!i||distance(p,points[i-1])>0).map(p=>[...p]);if(pts.length<2)return[];
  const end=[...pts.at(-1)],dir=direction(pts.at(-2),end),head=style.head;
  if(head!=="dots"){
    const previous=pts.at(-2),trim=Math.min(6*scale,distance(previous,end));
    pts.at(-1)[0]-=Math.sign(end[0]-previous[0])*trim;pts.at(-1)[1]-=Math.sign(end[1]-previous[1])*trim;
  }
  const out=[];
  const finish=e=>{e.border_color(color);if(style.dashed)e.border_dashed();return e;};
  for(let i=0;i<pts.length-1;i++){
    let[x1,y1]=pts[i],[x2,y2]=pts[i+1];const dx=Math.sign(x2-x1),dy=Math.sign(y2-y1);
    if(i>0){x1-=dx*w/2;y1-=dy*w/2;}
    if(i<pts.length-2){x2+=dx*w/2;y2+=dy*w/2;}
    // Native probe: a box thinner than 2px loses its single-side border. Leave one pixel behind the stroke.
    if(y1===y2)out.push(finish(placed(Math.min(x1,x2),y1-w/2,Math.abs(x2-x1),w+1).border_t(w)));
    else out.push(finish(placed(x1-w/2,Math.min(y1,y2),w+1,Math.abs(y2-y1)).border_l(w)));
  }
  if(head==="dots")for(const[x,y]of[points[0],end])out.push(placed(x-2.5*scale,y-2.5*scale,5*scale,5*scale).rounded(3*scale).bg(color));
  else{
    const vertical=dir==="up"||dir==="down",ox=dir==="right"?-6:vertical?-4:0,oy=dir==="down"?-6:dir==="up"?0:-4;
    out.push(placed(end[0]+ox*scale,end[1]+oy*scale,(vertical?8:6)*scale,(vertical?6:8)*scale).child(svg(`${assets}/rig-arrow-${head}-${dir}.svg`).w_full().h_full().text_color(color)));
  }
  return out;
}

function roundedLink(points,thickness=1.4,arrow=null,scale=1){
  const toward=(a,b,d)=>[a[0]+Math.sign(b[0]-a[0])*d,a[1]+Math.sign(b[1]-a[1])*d];
  const last=points.at(-1),prior=points.at(-2),end=toward(last,prior,Math.min(6*scale,distance(last,prior)));
  const route=[...points.slice(0,-1),end],samples=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const a=route[i-1],b=route[i],c=route[i+1],r=Math.min(7*scale,distance(a,b)/2,distance(b,c)/2);
    if(!r)continue;
    const start=toward(b,a,r),finish=toward(b,c,r);
    samples.push(start);
    for(let j=1;j<=5;j++){
      const t=j/5,u=1-t;
      samples.push(start.map((v,k)=>u*u*v+2*u*t*b[k]+t*t*finish[k]));
    }
  }
  samples.push(end);
  return strokePath(samples,thickness,arrow);
}

function strokePath(samples,thickness,arrow=null){
  const normals=[];
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    normals.push(length?[-dy/length,dx/length]:[0,0]);
  }
  const side=sign=>samples.map(([x,y],i)=>{
    const a=normals[Math.max(i-1,0)],b=normals[Math.min(i,normals.length-1)];
    const scale=sign*thickness/2/(1+a[0]*b[0]+a[1]*b[1]||1);
    return [x+(a[0]+b[0])*scale,y+(a[1]+b[1])*scale];
  });
  const path=kit.PathBuilder.fill().add_polygon([...side(1),...side(-1).reverse()],true);
  if(arrow)path.add_polygon(arrow,true);
  return path.build();
}

function panelCurve([x1,y1],[x2,y2]){
  const steps=Math.max(8,Math.ceil(Math.hypot(x2-x1,y2-y1)/4));
  return Array.from({length:steps+1},(_,i)=>{
    const t=i/steps,u=1-t;
    return [x1+(x2-x1)*(t*t*t+1.5*u*t),y1+(y2-y1)*(3*u*t*t+t*t*t)];
  });
}

/** "N s" under a minute, then "N min", then "N h": the status line changes once a minute after the first, not every second. */
export function handoffAgo(seconds) {
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  return `${Math.floor(seconds / 3600)} h`;
}

export class RigGraph{
  constructor(){this.width=960;this.motion=new GraphMotion();this.selected=null;this.hovered=null;this.eventCursor=0;this.workProjection=new GraphWorkProjection();this.workRoutes=new Map();}
  reset(){this.workPulseTimer?.cancel?.();this.workPulseTimer=null;this.workPulseUntil=null;this.workPulseEpoch=(this.workPulseEpoch??0)+1;this.motion.leave();this.active=false;this.workProjection.reset();this.workRoutes.clear();this.windowDrag=null;this.windowResize=null;this.nodeDrag=null;this.moveMenu=null;this.hoverUntilMove=null;this.waitForGraphHover=false;this.suppressGraphClick=false;this.windowGap=null;this.dragMessage=null;}
  resize(size,cx){
    const width=Math.floor(size.width);
    if(!(width>0)||width===this.width)return;
    if(!isNarrowGraph(this.width)&&isNarrowGraph(width)){
      // Cancel before the old viewport can receive a release, even before redraw.
      if(this.nodeDrag?.moved)this.suppressGraphClick=true;
      this.nodeDrag=null;this.windowDrag=null;this.windowResize=null;this.hoverUntilMove=null;this.windowGap=null;
    }
    this.width=width;cx.notify();
  }
  render(t,cx,graph,{id,assets,running=false,reducedMotion=false,events=[],workRows=[],workReady=true,open,menu,windowKey,windowState,onWindowChange,pageHeight,now=Date.now()}={}){
    const schedule=(ms,fn)=>this.liveCx.timer.after(ms,live=>{this.liveCx=live;fn();}),notify=()=>this.liveCx?.notify?.();
    this.liveCx=cx;
    if(this.windowKey!==windowKey){
      this.windowKey=windowKey;this.pan=null;this.windowUndo=null;this.windowDrag=null;this.windowResize=null;this.nodeDrag=null;this.moveMenu=null;this.hoverUntilMove=null;this.waitForGraphHover=false;this.suppressGraphClick=false;this.windowGap=null;this.dragMessage=null;
    }
    const {lines:work}=running?this.workProjection.read(graph,workRows,now,{ready:workReady,reducedMotion}):{lines:[]};
    const workKey=JSON.stringify(work.map(line=>line.key).sort());
    const state=this.windowResize?normalizeGraphWindow(this.windowResize):windowState;
    const colW=state?.colW??208;
    const order=this.nodeDrag?.draft??windowState,orderKey=JSON.stringify([order?.pods,order?.seats]);
    const frozen=this.nodeDrag?.moved&&this.nodeDrag.freeze?this.nodeDrag.originalLayout:null;
    if(this.graphData!==graph||this.layoutWidth!==this.width||this.layoutWorkKey!==workKey||this.colW!==colW||this.orderKey!==orderKey||this.frozen!==frozen||!this.layout){
      const started=Date.now(),changed=this.graphData!==graph;
      if(changed||!this.graphModel)this.graphModel=graphColumnModel(graph);
      this.layout=routeGraphColumns(graph,this.width,{model:this.graphModel,colW,order,frozen,work:work.slice().sort((a,b)=>a.key.localeCompare(b.key))});
      this.graphData=graph;this.layoutWidth=this.width;this.layoutWorkKey=workKey;this.colW=colW;
      this.orderKey=orderKey;this.frozen=frozen;
      if(!frozen)this.slowRouting=(!changed&&this.slowRouting)||Date.now()-started>8;
    }
    const interactive=Boolean(onWindowChange)&&!this.layout.narrow;
    const zoom=interactive?windowState?.zoom??100:100;
    const base=this.layout,content={width:base.width,height:base.height};
    const saveWindow=(raw,cx)=>{
      const value=normalizeGraphWindow(raw);
      if(value?.pods||value?.seats){
        const automatic=routeGraphColumns(graph,this.width,{model:this.graphModel,colW,frozen:base});
        const differing=(ids,saved)=>{
          const order=reconcileGraphOrder(ids,saved);
          return order.some((id,i)=>id!==ids[i])?order:undefined;
        };
        const top=automatic.headings[0]?.origin;
        value.pods=differing(automatic.pods.filter(pod=>pod.id!==top).map(pod=>pod.id),value.pods);
        value.seats=Object.fromEntries(automatic.pods.flatMap(pod=>{
          const order=differing(pod.seats.map(seat=>seat.lid),value.seats?.[pod.id]);
          return order?[[pod.id,order]]:[];
        }));
      }
      onWindowChange(normalizeGraphWindow(value),cx);
    };
    const areaH=state?.areaH==null?(this.nodeDrag?.originalLayout.height??base.height)
      :Math.min(state.areaH,Math.max(200,pageHeight??state.areaH));
    const strip=10,fullViewport={width:this.width,height:areaH};
    const viewportAt=percent=>{
      const w=content.width*percent/100,h=content.height*percent/100;
      const needsY=h>areaH;
      const barX=interactive&&(w>this.width||needsY&&w>this.width-strip);
      const barY=interactive&&(needsY||barX&&h>areaH-strip);
      return {width:this.width-(barY?strip:0),height:areaH-(barX?strip:0)};
    };
    const viewport=viewportAt(zoom);
    const geometry=graphWindowGeometry(viewport,content,zoom,this.pan??{x:0,y:0});
    const scale=geometry.scale, px=value=>value*scale;
    if(this.scaledGraph?.base!==base||this.scaledGraph.scale!==scale)this.scaledGraph={base,scale,layout:scaleGraphWindow(base,scale)};
    const layout=this.scaledGraph.layout, width=layout.width;
    const panBy=(delta,cx)=>{this.pan=panGraphWindow(geometry,delta).pan;cx.notify();};
    const setZoom=(target,cx,at={x:viewport.width/2,y:viewport.height/2})=>{
      if(target===zoom)return;
      this.pan=zoomGraphWindow(viewportAt(target),content,geometry,target,at).pan;
      saveWindow({...windowState,v:1,zoom:target},cx);
    };
    const mono=settings()?.font_family??"monospace";
    if(reducedMotion){this.motion.entering=false;this.motion.started=true;}
    if(!this.active){this.active=true;this.eventCursor=events.at(-1)?.serial??0;if(running)this.motion.enter(schedule,notify,layout.pods.length+graph.seatCount,{reducedMotion});}
    if(running)for(const event of events){if(event.serial<=this.eventCursor)continue;this.eventCursor=event.serial;
      // This event-triggered render is the start frame; only fade and cleanup need a notify.
      this.motion.handoff(event,graph,(a,b)=>graphWorkPath(base,a,b)??graphHeadingWorkPath(base,a,b),schedule,notify,{notifyStart:false,reducedMotion,
        packets:true});}
    if(!this.focus&&!this.focusPending&&cx.focus_handle){this.focusPending=true;
      schedule(0,()=>{this.focus=this.liveCx.focus_handle();this.focusPending=false;notify();});}
    const focus=this.focus,emphasis=this.hovered??this.selected;
    const selectedSeat=layout.ent[this.selected];
    const panelSeat=this.panelOpen&&selectedSeat?.lid?base.ent[this.selected]:null;
    if(!panelSeat)this.panelOpen=false;
    const select=(seat,cx)=>{this.selected=seat;this.panelOpen=true;this.hovered=null;this.detail=null;this.expandedRelations=new Set();focus?.focus?.();cx.notify();};
    const closePanel=cx=>{this.panelOpen=false;this.hovered=null;this.detail=null;focus?.focus?.();cx.notify();};
    const resetLayout=cx=>{
      this.windowUndo={value:windowState,until:Date.now()+6000};
      this.pan={x:0,y:0};this.moveMenu=null;
      saveWindow(null,cx);
      const pending=this.windowUndo;
      cx.timer.after(6000,live=>{if(this.windowUndo===pending){this.windowUndo=null;live.notify();}});
    };
    const orderFor=(kind,member)=>{
      if(kind==="pod"){
        const fixed=layout.headings[0]?.origin;
        const boxes=layout.pods.filter(pod=>pod.id!==fixed);
        return {blocks:boxes.map(pod=>[pod.id]),boxes};
      }
      const pod=layout.ent[member]?.pod;
      if(!pod)return null;
      const blocks=graphSeatBlocks(pod,graph.edges.filter(e=>e.kind==="delegates_to"||e.kind==="spawned_by"));
      // The first heading seat anchors the orchestration pod.
      const movable=blocks.filter(block=>!block.includes(layout.headings[0]?.source));
      const boxes=movable.map(block=>layout.ent[block[0]]);
      return {pod,blocks:movable,boxes};
    };
    const draftMove=(kind,member,plan,slot)=>{
      const order=moveGraphBlock(plan.blocks,member,slot);
      if(kind==="pod")return {...windowState,v:1,pods:order};
      const anchor=layout.headings[0]?.source;
      const fixed=plan.pod.seats.map(seat=>seat.lid).filter(id=>!plan.blocks.some(block=>block.includes(id)));
      if(anchor&&fixed.includes(anchor))fixed.splice(fixed.indexOf(anchor),1),fixed.unshift(anchor);
      return {...windowState,v:1,seats:{...windowState?.seats,[plan.pod.id]:[...fixed,...order]}};
    };
    const moveBy=(kind,member,direction,cx)=>{
      const plan=orderFor(kind,member),at=plan?.blocks.findIndex(block=>block.includes(member))??-1,slot=at+direction;
      if(at<0||slot<0||slot>=plan.blocks.length)return;
      this.moveMenu=null;settleNodes(cx);saveWindow(draftMove(kind,member,plan,slot),cx);
    };
    const settleNodes=cx=>{
      if(reducedMotion)return;
      const token={};this.nodeSettle=token;
      cx.timer.after(120,live=>{if(this.nodeSettle===token){this.nodeSettle=null;live.notify();}});
    };
    const beginNodeDrag=(kind,member,box,event,cx)=>{
      this.suppressGraphClick=false;this.moveMenu=null;
      const plan=orderFor(kind,member),slot=plan?.blocks.findIndex(block=>block.includes(member))??-1;
      if(!interactive||!event.position||slot<0||plan.blocks.length<2)return;
      const local=event.local_position;
      const cursor={x:box.x+(local?.x??box.w/2),y:box.y+(local?.y??box.h/2)};
      const slots=plan.boxes.map(b=>({x:b.x+b.w/2,y:b.y+b.h/2}));
      this.nodeDrag={kind,member,box,plan,slot,initialSlot:slot,origin:slots[slot],cursor,start:event.position,
        pan:geometry.pan,inset:geometry.inset,freeze:this.slowRouting,originalLayout:base,slots};
      this.hovered=null;this.detail=null;
      cx.notify();
    };
    const cancelNode=(cx,word)=>{
      if(!this.nodeDrag)return;
      if(this.nodeDrag.moved)this.hoverUntilMove=this.nodeDrag.lastMove?.position??this.nodeDrag.start;
      this.suppressGraphClick=Boolean(this.nodeDrag.moved);
      this.nodeDrag=null;
      if(word){this.dragMessage=word;cx.timer.after(2200,live=>{if(this.dragMessage===word){this.dragMessage=null;live.notify();}});}
      cx.notify();
    };
    const menuAt=(kind,member,box,cx)=>{
      this.moveMenu={kind,member,x:box.x+box.w-140,y:box.y+20};cx.notify();
    };
    const root=div().id(id).relative().w_full().when(!panelSeat,e=>e.h(layout.height)).when(Boolean(focus),e=>e.track_focus(focus))
      .on_mouse_down("left",(event,cx)=>{cx.stop_propagation?.();focus?.focus?.();if(!panelSeat){
        if(interactive&&(geometry.max.x||geometry.max.y)&&event.position)this.windowDrag={kind:"pan",start:event.position,pan:geometry.pan};
        this.selected=null;this.moveMenu=null;cx.notify();
      }})
      .on_key_down((e,cx)=>{if(e.modifiers?.control||e.modifiers?.platform)return;
        const key=String(e?.key??"").toLowerCase().replace(/^arrow/,"");
        if(key==="escape"&&(this.nodeDrag||this.moveMenu)){cancelNode(cx);this.moveMenu=null;cx.stop_propagation?.();cx.notify();return;}
        if(e.modifiers?.alt){
          if(onWindowChange&&selectedSeat&&["left","right","up","down"].includes(key)){
            const axis=key==="left"||key==="right"?"pod":"seat";
            moveBy(axis,axis==="pod"?selectedSeat.pod.id:selectedSeat.lid,key==="left"||key==="up"?-1:1,cx);
            cx.stop_propagation?.();
          }
          return;
        }
        if(panelSeat){
          if(key==="escape"){cx.stop_propagation?.();closePanel(cx);}
          if(key==="left"||key==="right"){
            const seats=layout.pods.flatMap(pod=>pod.seats.map(s=>s.lid)),index=seats.indexOf(this.selected);
            cx.stop_propagation?.();
            const next=seats[index+(key==="left"?-1:1)];
            if(next)select(next,cx);
          }
          return;
        }
        if(interactive){
          const steps={left:{x:-48,y:0},right:{x:48,y:0},up:{x:0,y:-48},down:{x:0,y:48}};
          if(e.modifiers?.shift&&steps[key]){cx.stop_propagation?.();panBy(steps[key],cx);return;}
          const target=key==="+"||key==="="?stepGraphZoom(zoom,1):key==="-"?stepGraphZoom(zoom,-1):key==="0"?fitGraphZoom(fullViewport,content):key==="1"?100:null;
          if(target!==null){cx.stop_propagation?.();setZoom(target,cx);return;}
        }
        if(key==="escape"){this.selected=null;this.hovered=null;this.detail=null;cx.stop_propagation?.();cx.notify();}
        else if(["left","right","up","down"].includes(key)){this.selected=nearestGraphSeat(layout,this.selected,key);cx.stop_propagation?.();cx.notify();}
        else if(["enter","return"].includes(key)&&this.selected){cx.stop_propagation?.();select(this.selected,cx);}})
      .when(!interactive||Boolean(panelSeat),e=>e.on_size_change((size,cx)=>this.resize(size,cx)));
    // Local motion reaches either layout, while window-level motion also fires over the popup.
    if(this.waitForGraphHover)root.on_mouse_move?.((_event,cx)=>{
      this.waitForGraphHover=false;cx.notify();
    });
    const nativeInk=typeof kit.PathBuilder?.fill==='function'&&typeof globalThis.window?.paint_path==='function'&&!frozen;
    // Native loops need one notification when the idle debounce ends.
    const pulseUntil=work.reduce((at,line)=>line.pulseUntil?Math.min(at,line.pulseUntil):at,Infinity);
    const nextPulse=Number.isFinite(pulseUntil)?pulseUntil:null;
    if(this.workPulseUntil!==nextPulse){
      this.workPulseTimer?.cancel?.();this.workPulseTimer=null;this.workPulseUntil=nextPulse;
      const epoch=this.workPulseEpoch=(this.workPulseEpoch??0)+1;
      if(nextPulse!==null)this.workPulseTimer=schedule(Math.max(0,nextPulse-now),()=>{
        if(this.workPulseEpoch!==epoch)return;
        this.workPulseTimer=null;this.workPulseUntil=null;this.workProjection.expire();notify();
      });
    }
    if(panelSeat)return root.child(this.seatPanel(t,graph,base,panelSeat,{id,assets,running,nativeInk,work,workRows,open,menu,select,closePanel}));
    let index=0;const entrance=new Map();for(const p of layout.pods){entrance.set("pod:"+p.id,index++);for(const s of p.seats)entrance.set(s.lid,index++);}
    const nodeMotion=(e,key,y)=>{
      if(!running||!this.motion.entering){
        if(this.nodeSettle)e.transition("left",{duration:120,easing:"ease-out"}).transition("top",{duration:120,easing:"ease-out"});
        return e;
      }
      const delay=Math.min(entrance.get(key)*50,2000);
      return e.top(y+(this.motion.started?0:8)).opacity(this.motion.started?1:0)
        .transition("opacity",{duration:200,delay,easing:"ease-out"}).transition("top",{duration:200,delay,easing:"ease-out"});
    };
    const dragging=this.nodeDrag?.moved?this.nodeDrag:null;
    const showHover=!this.nodeDrag&&!this.hoverUntilMove&&!this.moveMenu&&!this.waitForGraphHover;
    const floating=[];
    const drawNode=(element,ghost,lifted=false)=>{
      if(!ghost){root.child(element);return;}
      if(lifted&&typeof element.shadow_md==="function")element.shadow_md();
      floating.push(element);
    };
    const ghostFor=(pod,lid=null)=>{
      if(!dragging)return null;
      const members=dragging.plan.blocks[dragging.initialSlot];
      const target=dragging.kind==="pod"?layout.ent["pod:"+dragging.member]:layout.ent[dragging.member];
      if(!target||!(dragging.kind==="pod"?members.includes(pod):members.includes(lid)))return null;
      return {x:dragging.box.x+dragging.delta.x-target.x,y:dragging.box.y+dragging.delta.y-target.y};
    };
    for(const p of layout.pods){
      const ghost=ghostFor(p.id);
      if(ghost)root.child(placed(p.x,p.y,p.w,p.h).rounded(px(8)).border_1().border_dashed().border_color(t.accent));
      const y=p.y+(ghost?.y??0);
      drawNode(nodeMotion(placed(p.x+(ghost?.x??0),y,p.w,p.h).id(id+"-pod-"+p.id).rounded(px(8)).bg(t.raised)
        .border_1().border_color(ghost?t.accent:t.border),"pod:"+p.id,y),ghost,true);
    }
    if(layout.noDelegation&&layout.pods.length){
      const first=layout.pods[0],bottom=Math.max(...layout.pods.filter(p=>p.row===0).map(p=>p.y+p.h));
      root.child(placed(first.x,bottom+3,width-first.x,16).text_size(11).text_color(t.dim).child("No delegation in this rig's spec."));
    }
    if(this.workLayout!==layout){this.workRoutes.clear();this.workLayout=layout;}
    for(const line of work)if(!this.workRoutes.has(line.key))this.workRoutes.set(line.key,graphWorkPath(layout,line.source,line.target));
    const hasWorkLines=work.some(line=>this.workRoutes.get(line.key));
    const headingLabels=[];
    const headingPacket=[...this.motion.paths.values()].some(path=>path.packet&&path.route.plan?.type==="heading-work");
    for(const [i,bracket] of layout.brackets.entries()){
      const {heading,x,end,y,label,titleHeight}=bracket;
      if(label){
        const last=layout.brackets.findLast(part=>part.heading===heading&&part.row===bracket.row);
        const title=singleLineText(graphHeadingTitle(graph,heading));
        const labelWidth=layout.narrow?width-32:Math.min(width-px(32),Math.max(last.end-x,px(title.length*6.4+20)));
        const labelX=layout.narrow?16:Math.max(px(16),Math.min(width-labelWidth-px(16),(x+last.end-labelWidth)/2));
        const titleY=y-titleHeight-px(4);
        headingLabels.push(placed(labelX,titleY,Math.max(1,labelWidth),titleHeight).id(id+"-heading-"+i).tooltip(title)
          .whitespace_normal().line_height(px(16)+"px").text_size(px(11.5)).text_color(t.muted)
          .when(!layout.narrow,e=>e.text_center())
          .when((hasWorkLines||headingPacket)&&heading===layout.headings[0],e=>e.bg(t.background))
          .child(title));
        if(!layout.narrow&&heading===layout.headings[0]){
          const top=layout.pods[0],stemY=top.y+top.h;
          root.child(placed(top.x+top.w/2,stemY,px(2),titleY-stemY).border_l(px(1.25)).border_color(t.dim));
        }
      }
      if(!layout.narrow)root.children([
        placed(x,y,end-x,px(2)).border_t(px(1.25)).border_color(t.dim),
        placed(x,y,px(2),px(6)).border_l(px(1.25)).border_color(t.dim),
        placed(end-px(1),y,px(2),px(6)).border_l(px(1.25)).border_color(t.dim),
      ]);
    }
    const edges=placed(0,0,width,layout.height).id(id+"-edges");
    if(frozen)edges.opacity(.4);
    if(running&&this.motion.entering)edges.opacity(this.motion.started?1:0).transition("opacity",{duration:300,delay:Math.min(index*50+100,2000),easing:"ease-out"});
    let hasStaticPodLinks=false;
    for(const pl of layout.plans)if(!pl.e.workOnly&&!work.some(line=>line.source===pl.e.from&&line.target===pl.e.to)){
      const fallback=graphPathElements(pl.pts,pl.e.kind,t,assets,{color:t.accent,width:px(1.4),scale,head:"fill",dashed:false});
      hasStaticPodLinks||=pl.type!=="chain";
      const dim=hasWorkLines&&pl.type!=="chain";
      const link=dim?placed(0,0,width,layout.height).opacity(.45):edges;
      if(nativeInk&&pl.pts.length>2){
        pl.ink??=roundedLink(pl.pts,px(1.4),null,scale);
        const solid=hasWorkLines&&pl.type!=="chain"?kit.Background?.solid?.(t.accent):null;
        link.child(window.paint_path(pl.ink,solid?.opacity?.(.45)??t.accent).absolute().inset_0()).child(fallback.at(-1));
      }else link.children(fallback);
      if(dim)edges.child(link);
    }
    root.child(edges);
    if(this.taskRows!==workRows){this.taskRows=workRows;this.tasksByDestination=graphTasksByDestination(workRows);}
    const workBySeat=new Map(),headingSources=new Map(layout.headings.map(heading=>[heading.source,heading]));
    const linedRows=new Set(work.flatMap(line=>line.rows));
    if(running)for(const seat of graph.pods.flatMap(pod=>pod.seats)){
      const rows=graphWorkForSeat(workRows,seat,{byDestination:this.tasksByDestination,sorted:false});
      if(!rows.length)continue;
      const withoutWire=rows.filter(row=>!linedRows.has(row));
      const active=withoutWire.length>0&&seat.status==="active";
      const tips=withoutWire.slice(0,8).map(row=>singleLineText(row.summary??"Task")||"Task");
      if(withoutWire.length>8)tips.push(`+ ${withoutWire.length-8} more`);
      workBySeat.set(seat.lid,{count:rows.length,tips,active,working:seat.status==="active",idle:seat.status==="idle",pulse:active&&!reducedMotion});
    }
    const taskCount=[...workBySeat.values()].reduce((count,entry)=>count+entry.count,0);
    for(const line of work){
      const entry=workBySeat.get(line.target);
      if(!entry)continue;
      entry.tips.push(line.tip);
      if(line.pulseUntil!==null)entry.idle=false;
      if(!this.workRoutes.get(line.key)){
        entry.active||=line.status==="active"||line.pulseUntil!==null;
        entry.pulse||=line.pulse;
      }
    }
    const steadyWork=new Map(),workLegend=new Map();
    // Every working line breathes in one shared layer, so all of them share one phase (and one native loop).
    let breathing=null;
    for(const [i,line]of work.entries()){
      const route=this.workRoutes.get(line.key);if(!route)continue;
      const label=line.dashed?'open task, seat idle'
        :line.color==='ansi3'?'open task, seat needs you or blocked'
        :line.status==='terminal_gone'?'open task, seat unreachable'
        :line.color==='muted'?'open task, seat stopped'
        :(line.pulseUntil!==null||line.status==='active')?'open task, seat working':'open task';
      workLegend.set(label,{color:t[line.color],width:2,dashed:line.dashed});
      if(nativeInk&&(!route.ink||route.ink.dashed!==line.dashed)){
        const segments=graphWorkInk(route.points,px(2),{dashed:line.dashed,scale});
        const absolute=(segment,polygon)=>polygon.map(([x,y])=>[x+segment.x,y+segment.y]);
        let path;
        if(!line.dashed&&route.points.length>2&&route.plan?.type!=="heading-work"){
          const last=segments.at(-1);
          path=roundedLink(route.points,px(2),absolute(last,last.polygons.at(-1)),scale);
        }else{
          const builder=kit.PathBuilder.fill();
          for(const segment of segments)for(const polygon of segment.polygons)builder.add_polygon(absolute(segment,polygon),true);
          path=builder.build();
        }
        // A render can be interrupted during construction. Publish only the complete
        // geometry and Path together, so the next draw retries an unfinished build.
        route.ink={segments,path,dashed:line.dashed};
      }
      // NativePath ignores element opacity on 0.1.16. Background alpha is
      // honoured; older hosts and border/SVG paths keep an opacity wrapper.
      const animated=line.pulse&&!reducedMotion;
      if(animated&&!breathing){
        breathing=placed(0,0,width,layout.height).id(id+'-work-breathing').opacity(line.opacity);
        if(typeof breathing.loop==='function')breathing.loop('opacity',WORK_PULSE);
      }
      const layer=animated?breathing:null;
      let alpha=null;
      if(!layer&&nativeInk&&typeof kit.Background?.solid==='function'){
        const color=t[line.color];
        if(route.workPaint?.color!==color||route.workPaint?.opacity!==line.opacity){
          const solid=kit.Background.solid(color);
          if(typeof solid?.opacity==='function')route.workPaint={color,opacity:line.opacity,value:solid.opacity(line.opacity)};
        }
        alpha=route.workPaint?.color===color&&route.workPaint?.opacity===line.opacity?route.workPaint.value:null;
      }
      const key=alpha?'alpha':`wrapper-${i}`;
      if(!layer&&!steadyWork.has(key)){
        const plane=placed(0,0,width,layout.height).id(id+'-work-steady'+(alpha?'':`-${key}`));
        if(!alpha)plane.opacity(line.opacity);
        steadyWork.set(key,plane);
      }
      const target=layer??steadyWork.get(key);
      if(nativeInk){
        const paint=window.paint_path(route.ink.path,alpha??t[line.color]).absolute().inset_0();
        paint.id(id+'-work-'+i);
        target.child(paint);
        // Native Path has no tooltip listeners. Plain divs keep hover bounds on the actual segments.
        target.children(route.ink.segments.map(segment=>placed(segment.x,segment.y,segment.w,segment.h).tooltip(line.tip)));
      }else target.children(graphPathElements(route.points,'delegates_to',t,assets,{color:t[line.color],width:px(2),scale,dashed:line.dashed}).map((el,j)=>{
        if(j===0)el.id(id+'-work-'+i);
        return el.tooltip(line.tip);
      }));
    }
    // Steady routes must not cover breathing segments or their hover targets.
    if(frozen){
      const still=placed(0,0,width,layout.height).opacity(.4);
      still.children([...steadyWork.values(),...(breathing?[breathing]:[])]);
      root.child(still);
    }else root.children([...steadyWork.values(),...(breathing?[breathing]:[])]);
    if(running)for(const path of this.motion.paths.values()){
      const route=path.cross?null:graphWorkPath(layout,path.source,path.target);
      const baseRoute=path.cross?null:graphWorkPath(base,path.source,path.target)??graphHeadingWorkPath(base,path.source,path.target);
      if((layout.narrow&&baseRoute?.plan?.type!=="heading-work")||(!path.cross&&!baseRoute)){
        if(path.packet)path.packetRouteChanged=true;
        continue;
      }
      let points=route?.points??baseRoute?.points.map(point=>point.map(px));
      const kind=route?.plan?.e.kind??baseRoute?.plan?.e.kind??"can_observe";
      if(path.cross){const seat=layout.ent[path.target??path.source];if(!seat)continue;const x=seat.x+seat.w/2;
        points=path.target?[[x,0],[x,seat.y]]:[[x,seat.y],[x,0]];
      }
      const workRoute=path.packet&&this.workRoutes.get(JSON.stringify([path.source,path.target]));
      if(!workRoute&&points){
        const layer=placed(0,0,width,layout.height).id(id+"-lit-"+path.key+"-"+path.version).opacity(path.fading?0:1);
        if(!reducedMotion){
          if(path.packetIndex>=0&&typeof layer.loop==="function")layer.loop("opacity",WORK_PULSE);
          else layer.transition("opacity",{duration:path.fading?GRAPH_FADE_MS:0,easing:"ease-out"});
        }
        const strokes=graphPathElements(points,kind,t,assets,{color:t.ansi2,width:look(kind).width+1,dashed:false});
        if(!path.cross){
          const tip=graphWorkPairTip(singleLineText(path.source),singleLineText(path.target));
          for(const stroke of strokes)stroke.tooltip(tip);
        }
        layer.children(strokes);
        if(path.cross){const other=path.target?path.event.from:path.event.to,at=other.lastIndexOf("@"),x=points[0][0];
          layer.child(placed(Math.min(x+8,this.width-180),2,172,16).text_size(11).text_color(t.muted)
            .child(`${path.target?"from":"to"} ${other.slice(at+1)} · ${other.slice(0,at)}`));
        }
        root.child(layer);
      }
      if(path.packet&&!reducedMotion){
        const previous=path.route.points,current=baseRoute.points;
        if(previous.length!==current.length||previous.some(([x,y],i)=>x!==current[i][0]||y!==current[i][1])){
          path.packetRouteChanged=true;
        }
        if(path.packetRouteChanged)continue;
        const original=path.route.points[path.packetIndex];
        const point=original?.map(px);
        if(point){
          const packet=placed(point[0]-px(3),point[1]-px(3),px(6),px(6))
            .id(id+"-packet-"+path.version).rounded(px(3)).bg(t.ansi2);
          if(path.packetDuration)packet.transition("left",{duration:path.packetDuration,easing:"linear"})
            .transition("top",{duration:path.packetDuration,easing:"linear"});
          root.child(packet);
        }
      }
    }
    root.children(headingLabels);
    for(const p of layout.pods){
      const label=p.label??p.id;
      const leftPad=p.leftPad??px(10),podGhost=ghostFor(p.id),headerY=p.y+px(4)+(podGhost?.y??0);
      const header=placed(p.x+leftPad+(podGhost?.x??0),headerY,p.w-leftPad-(p.rightPad??px(10)),p.headerHeight-px(8)).id(id+"-pod-meta-"+p.id)
        .when(showHover,el=>el.tooltip(label).on_hover((on,cx)=>{this.detail=on?`${label} · ${p.id} · ${counted(p.seats.length,"seat")}`:null;cx.notify();}))
        .when(Boolean(onWindowChange),el=>el
          .on_mouse_down("left",(event,cx)=>{cx.stop_propagation?.();focus?.focus?.();beginNodeDrag("pod",p.id,p,event,cx);})
          .on_mouse_down("right",(_event,cx)=>{cx.stop_propagation?.();focus?.focus?.();if(this.nodeDrag)cancelNode(cx);else menuAt("pod",p.id,p,cx);}))
        .child(h_flex().w_full().gap(px(8)).items_start()
          .child(div().id(id+"-pod-label-"+p.id).flex_1().min_w(0).whitespace_normal().line_height(px(16)+"px").text_size(px(11.5)).text_color(t.muted).child(label))
          .child(div().flex_none().text_size(px(11)).text_color(t.dim).child(counted(p.seats.length,"seat"))));
      drawNode(nodeMotion(header,"pod:"+p.id,headerY),podGhost);
      for(const seat of p.seats){const s=layout.ent[seat.lid],status=running?(seat.status??seatStatus(seat.node??{})):null;
        const needs=["blocked","needs_input","attention_required"].includes(status),parts=seat.lid.split(".");
        const fullModel=singleLineText(seat.model??""),model=fullModel.split("/").at(-1);
        const watchers=layout.observers.get(seat.lid);
        const tags=layout.tags.get(seat.lid)??[],tasks=workBySeat.get(seat.lid);
        const seatGhost=ghostFor(p.id,seat.lid),ghost=podGhost??seatGhost,cardY=s.y+(ghost?.y??0);
        const liftedSeat=Boolean(seatGhost&&!podGhost);
        if(seatGhost&&!podGhost)root.child(placed(s.x,s.y,s.w,s.h).rounded(px(6)).border_1().border_dashed().border_color(t.accent));
        const card=placed(s.x+(ghost?.x??0),cardY,s.w,s.h).id(id+"-seat-"+seat.lid).px(px(9)).py(px(7)).rounded(px(6)).bg(t.background).border_1().border_color(liftedSeat?t.accent:needs?t.blocked:emphasis===seat.lid?t.input:t.border).cursor_pointer()
          .when(showHover,el=>el.tooltip(running ? `Show ${seat.lid}'s relationships; right-click for its actions` : "Show seat relationships")
            .on_hover((on,cx)=>{this.hovered=on?seat.lid:null;cx.notify();}))
          .on_mouse_down("left",(event,cx)=>{cx.stop_propagation?.();focus?.focus?.();if(onWindowChange)beginNodeDrag("seat",seat.lid,s,event,cx);})
          .on_mouse_down("right",(_e,cx)=>{cx.stop_propagation?.();if(this.nodeDrag)cancelNode(cx);
            else if(onWindowChange){focus?.focus?.();menuAt("seat",seat.lid,s,cx);}else if(running)menu?.(seat);})
          .on_click((_e,cx)=>{
            if(this.nodeDrag?.moved||this.suppressGraphClick){this.suppressGraphClick=false;return;}
            cx.stop_propagation?.();select(seat.lid,cx);
          })
          .child(h_flex().h(px(16)).gap(px(6)).items_center().child(svg(`${assets}/rig-seat.svg`).size(px(12)).text_color(t.muted))
            .child(h_flex().min_w(0).flex_1().child(div().text_size(px(12.5)).text_color(t.dim).child(parts.shift()+"."))
              .child(div().truncate().text_size(px(12.5)).font_semibold().text_color(t.foreground).child(parts.join("."))))
            .when(headingSources.has(seat.lid),e=>e.child(div().flex_none().text_size(px(10)).text_color(t.dim).child("Lead")))
            .when(Boolean(tasks),e=>e.child(div().id(id+"-seat-tasks-"+seat.lid).flex_none().px(4).rounded(3)
              .text_size(px(10)).border_1().border_color(tasks.idle?t.dim:t.ansi2).text_color(tasks.idle?t.dim:t.ansi2)
              .when(showHover,el=>el.tooltip([counted(tasks.count,"task")+" in progress"+(tasks.idle?" · seat idle":""),...tasks.tips].join("\n")))
              .child(String(tasks.count))))
            .when(running,e=>e.child(statusMarkElement({div,svg},t,status,{cell:px(14),iconOf:name=>`${assets}/${name}.svg`}))));
        card.child(h_flex().h(px(18)).mt(px(3)).gap(px(6)).items_center().child(div().px(px(5)).h(px(16)).rounded(px(3)).bg(t.raised).text_size(px(10.5)).font_family(mono).text_color(t.muted).child(statusWord(seat.runtime??"?","runtime")))
          .child(div().flex_1())
          .when(Boolean(watchers),e=>e.child(h_flex().flex_none().gap(3).items_center().when(showHover,el=>el.tooltip(counted(watchers,"observer")))
            .child(svg(`${assets}/rig-follow.svg`).size(11).text_color(t.dim)).child(div().text_size(10).text_color(t.dim).child(String(watchers)))))
        );
        if(model)card.child(div().h(px(15)).truncate().when(showHover,el=>el.tooltip(fullModel))
          .text_size(px(11)).text_color(t.dim).child(model));
        if(tags.length)card.child(h_flex().gap(6).items_center().mt(3)
          .children(tags.slice(0,1).map(({peer,incoming,count})=>div().truncate().text_size(10.5).text_color(t.accent).cursor_pointer()
            .when(showHover,el=>el.tooltip(`Show ${peer}'s relationships`))
            .on_click((_e,cx)=>{cx.stop_propagation?.();select(peer,cx);}).child(`${incoming?"←":"→"} ${count?counted(count,"seat"):peer}`)))
          .when(tags.length>1,e=>e.child(div().text_size(10.5).text_color(t.dim).child(`+${tags.length-1}`))));
        if(tasks?.active||tasks?.working){
          const ring=div().absolute().inset_0().rounded(6).border_1().border_color(t.ansi2).opacity(.7);
          card.child(tasks.pulse&&typeof ring.loop==="function"?ring.loop("opacity",WORK_PULSE):ring);
        }
        if(emphasis===seat.lid)card.child(div().absolute().left(1).top(1).right(1).bottom(1).rounded(5).border_1().border_color(t.input));
        drawNode(nodeMotion(card,seat.lid,cardY),ghost,liftedSeat);
        const flash=this.motion.flashes.get(seat.lid);if(running&&flash){
          const holder=placed(s.x-4,s.y-4,s.w+8,s.h+8).id(id+"-flash-"+seat.lid+"-"+flash.version).opacity(flash.fading?0:1);
          if(!reducedMotion)holder.transition("opacity",{duration:flash.fading?GRAPH_FADE_MS:0,easing:"ease-out"});
          holder.child(div().w_full().h_full().rounded(9).border(2).border_color(t.ansi2).opacity(.9));root.child(holder);
        }
      }
    }
    root.children(floating);
    if(this.moveMenu&&onWindowChange){
      const picked=this.moveMenu,plan=orderFor(picked.kind,picked.member);
      const at=plan?.blocks.findIndex(block=>block.includes(picked.member))??-1;
      const entry=(key,label,enabled,action)=>h_flex().id(id+"-move-"+key).h(26).px(8).items_center().text_size(11)
        .text_color(enabled?t.foreground:t.dim).child(label)
        .when(enabled,el=>el.cursor_pointer().on_click((_e,cx)=>{cx.stop_propagation?.();action(cx);}));
      const seatActions=picked.kind==="seat",menuWidth=138,menuHeight=seatActions?133:80;
      const left=geometry.pan.x-geometry.inset.x,top=geometry.pan.y-geometry.inset.y;
      const x=Math.max(left,Math.min(picked.x,left+viewport.width-menuWidth));
      const preferredY=picked.y+menuHeight<=top+viewport.height?picked.y:picked.y-menuHeight;
      const y=Math.max(top,Math.min(preferredY,top+viewport.height-menuHeight));
      const popup=v_flex().id(id+"-move-menu").absolute().left(x).top(y).w(menuWidth).h(menuHeight)
        .rounded(5).bg(t.background).border_1().border_color(t.border)
        .on_mouse_down("left",(_e,cx)=>cx.stop_propagation?.());
      if(seatActions){
        const seat=layout.ent[picked.member];
        popup.child(entry("open","Open seat",Boolean(open&&seat),cx=>{this.moveMenu=null;open?.(seat);cx.notify();}))
          .child(entry("actions","Seat actions…",Boolean(menu&&seat),cx=>{
            this.moveMenu=null;this.waitForGraphHover=true;this.hovered=null;this.detail=null;
            menu?.(seat);cx.notify();
          }))
          .child(div().h(1).bg(t.border));
      }
      const horizontal=picked.kind==="pod";
      popup.children([
        entry("previous",horizontal?"Move left":"Move up",at>0,cx=>moveBy(picked.kind,picked.member,-1,cx)),
        entry("next",horizontal?"Move right":"Move down",at>=0&&at+1<plan.blocks.length,cx=>moveBy(picked.kind,picked.member,1,cx)),
        entry("reset","Reset layout",Boolean(windowState),resetLayout),
      ]);
      root.child(popup);
    }
    const count=[counted(graph.seatCount??graph.pods.reduce((n,p)=>n+p.seats.length,0),"seat"),counted(graph.pods.length,"pod"),counted(graph.edges.length,"edge")].join(" · ");
    const last=running&&this.motion.last,baseNote=last?`Last handoff ${handoffAgo(Math.max(0,Math.floor((now-Number(new Date(last.at)))/1000)))} ago: ${last.source??last.from} → ${last.target??last.to}`:count;
    const note=this.dragMessage??(taskCount?`${counted(taskCount,'task')} in progress · ${last?'last'+baseNote.slice(4):baseNote}`:baseNote);
    const seat=emphasis&&layout.ent[emphasis];
    const detail=this.detail??(seat?[seat.lid,seat.runtime,seat.model,seat.profile,running?statusLook(seat.status??seatStatus(seat.node??{})).word:null,
      ...["pendingWorkCount","inProgressWorkCount","blockedWorkCount"].filter(k=>running&&Number.isFinite(seat.node?.[k])).map(k=>`${seat.node[k]} ${k==="pendingWorkCount"?"pending":k==="inProgressWorkCount"?"in progress":"blocked"}`)].filter(Boolean).join(" · "):null);
    // The legend shrinks and wraps inside its own box at narrow widths (its items are fixed, so the row's shape depends on the width alone).
    const legend=h_flex().id(id+"-legend").flex_shrink(1).min_w(0).flex_wrap().gap(12)
      .when(hasStaticPodLinks,el=>el.child(h_flex().gap(5).items_center()
        .child(div().relative().w(24).h(10).children(graphPathElements([[0,5],[22,5]],"delegates_to",t,assets,{color:t.accent,width:1.4})))
        .child(div().text_size(11).text_color(t.muted).child("pod link"))));
    for(const [label,style]of workLegend)legend.child(h_flex().gap(5).items_center()
      .child(div().relative().w(24).h(10).children(graphPathElements([[0,5],[22,5]],'delegates_to',t,assets,style)))
      .child(div().text_size(11).text_color(t.muted).child(label)));
    const controls=interactive?h_flex().items_center().gap(4):null;
    const button=(key,label,tip,action,enabled=true)=>div().id(id+"-"+key).h(22).px(6).rounded(4).bg(t.raised)
      .text_size(11).text_color(enabled?t.foreground:t.dim).tooltip(tip).child(label)
      .when(enabled,e=>e.cursor_pointer().on_click((_event,cx)=>action(cx)));
    if(controls){
      const link=(key,label,tip,action)=>div().id(id+"-"+key).text_size(11).text_color(t.accent).cursor_pointer()
        .tooltip(tip).on_click((_event,cx)=>action(cx)).child(label);
      const layoutCommand=(label,action)=>h_flex().items_center().gap(4)
        .child(div().text_size(11).text_color(t.dim).child(label+" ·")).child(action);
      const undo=this.windowUndo;
      if(undo&&now<undo.until)controls.child(layoutCommand("Layout reset",link("layout-undo","Undo","Restore the previous graph layout",cx=>{
        this.windowUndo=null;saveWindow(undo.value,cx);
      })));
      else if(windowState)controls.child(layoutCommand("Custom layout",link("layout-reset","Reset","Reset the graph layout",resetLayout)));
      controls.children([
        button("zoom-out","−","Zoom out (−)",cx=>setZoom(stepGraphZoom(zoom,-1),cx),zoom>50),
        button("zoom-value",zoom+"%",zoom<50?"Fitted to the graph.":"Original size (1)",cx=>setZoom(100,cx)),
        button("zoom-in","+","Zoom in (+)",cx=>setZoom(stepGraphZoom(zoom,1),cx),zoom<200),
        button("zoom-fit","Fit","Fit the graph (0)",cx=>setZoom(fitGraphZoom(fullViewport,content),cx)),
      ]);
    }
    const moveNode=(event,cx)=>{
      const drag=this.nodeDrag;
      if(!drag||!event.position)return;
      if(!drag.moved&&!dragStarted(drag.start,event.position))return;
      drag.moved=true;
      const at=event.local_position;
      const edge=(v,max)=>v<24?-12:v>max-24?12:0;
      const scroll={...geometry,pan:this.pan??geometry.pan};
      const newPan=at?panGraphWindow(scroll,{x:edge(at.x,viewport.width),y:edge(at.y,viewport.height)}).pan:scroll.pan;
      drag.lastMove=event;
      if((newPan.x!==scroll.pan.x||newPan.y!==scroll.pan.y)&&!drag.scrollPending){
        drag.scrollPending=true;
        cx.timer.after(16,live=>{
          if(this.nodeDrag!==drag)return;
          drag.scrollPending=false;this.dragMove?.(drag.lastMove,live);
        });
      }
      this.pan=newPan;
      drag.delta={x:event.position.x-drag.start.x+newPan.x-drag.pan.x+drag.inset.x-geometry.inset.x,
        y:event.position.y-drag.start.y+newPan.y-drag.pan.y+drag.inset.y-geometry.inset.y};
      const pointer={x:drag.cursor.x+drag.delta.x,y:drag.cursor.y+drag.delta.y};
      const over=layout.pods.find(pod=>pointer.x>=pod.x&&pointer.x<=pod.x+pod.w&&pointer.y>=pod.y&&pointer.y<=pod.y+pod.h);
      drag.invalid=drag.kind==="seat"&&over&&over.id!==drag.plan.pod.id;
      const anchor={x:drag.origin.x+drag.delta.x,y:drag.origin.y+drag.delta.y};
      drag.pending=drag.invalid?drag.initialSlot:landingSlot(drag.slots,anchor,drag.pending??drag.slot);
      const applySlot=()=>{
        if(drag.slot===drag.pending)return;
        drag.slot=drag.pending;
        drag.slotAt=Date.now();
        drag.draft=drag.slot===drag.initialSlot?null:draftMove(drag.kind,drag.member,drag.plan,drag.slot);
      };
      if(drag.pending!==drag.slot){
        const remaining=16-(Date.now()-(drag.slotAt??-Infinity));
        if(remaining<=0)applySlot();
        else if(!drag.framePending){
          drag.framePending=true;
          cx.timer.after(remaining,live=>{
            if(this.nodeDrag!==drag)return;
            drag.framePending=false;applySlot();live.notify();
          });
        }
      }
      cx.notify();
    };
    this.dragMove=moveNode;
    const dropNode=cx=>{
      const drag=this.nodeDrag;
      if(!drag)return;
      if(drag.invalid){cancelNode(cx,"Seats stay in their pod");return;}
      this.nodeDrag=null;
      const slot=drag.pending??drag.slot;
      if(drag.moved){
        this.hoverUntilMove=drag.lastMove?.position??drag.start;
        this.suppressGraphClick=true;
        if(slot!==drag.initialSlot){settleNodes(cx);saveWindow(draftMove(drag.kind,drag.member,drag.plan,slot),cx);}
      }
      cx.notify();
    };
    const frame=interactive?this.graphViewport(t,root,{
      id,base,viewport,areaH,strip,geometry,windowState,onWindowChange:saveWindow,pageHeight,setZoom,panBy,zoom,moveNode,dropNode,cancelNode,
    }):root;
    return v_flex().w_full().rounded(8).border_1().border_color(t.border)
      // The row never wraps: the status keeps at least 120 px, takes what the legend leaves and ends in an ellipsis, so its length (it changes every
      // second) never moves the legend.
      .child(h_flex().id(id+"-header").px(16).py(7).gap(12).items_center()
        .child(div().id(id+"-status").flex_1().min_w(120).text_size(11.5).text_color(t.dim).truncate().child(detail??note)).child(legend)
        .when(Boolean(controls),e=>e.child(controls)))
      .when(layout.noDelegation&&!layout.pods.length,e=>e.child(div().px(16).text_size(11).text_color(t.dim).child("No delegation in this rig's spec.")))
      .child(frame);
  }

  graphViewport(t,root,{id,base,viewport,areaH,strip,geometry,windowState,onWindowChange,pageHeight,setZoom,panBy,zoom,moveNode,dropNode,cancelNode}){
    const {scale,pan,inset}=geometry;
    const point=event=>event.local_position??(event.position&&this.viewportOrigin
      ?{x:event.position.x-this.viewportOrigin.x,y:event.position.y-this.viewportOrigin.y}:undefined);
    const clip=div().id(id+"-viewport").relative().w(viewport.width).h(viewport.height).overflow_hidden()
      .on_scroll_wheel((event,cx)=>{
        const delta=event.delta??{x:0,y:0},mods=event.modifiers??{};
        if(mods.control||mods.platform){
          if(delta.y){cx.stop_propagation?.();setZoom(stepGraphZoom(zoom,Math.sign(delta.y)),cx,point(event));}
        }else if((mods.shift?geometry.max.x:geometry.max.y)||delta.x&&geometry.max.x){
          cx.stop_propagation?.();panBy(mods.shift?{x:-(delta.x||delta.y),y:0}:{x:-delta.x,y:-delta.y},cx);
        }
      })
      .child(root.absolute().left(inset.x-pan.x).top(inset.y-pan.y).w(base.width*scale));
    if(typeof clip.on_pinch==="function")clip.on_pinch((event,cx)=>{
      if(event.delta){cx.stop_propagation?.();setZoom(stepGraphZoom(zoom,Math.sign(event.delta)),cx,point(event));}
    });
    const resize=(kind,value)=>div().on_mouse_down("left",(event,cx)=>{
      cx.stop_propagation?.();
      if(event.click_count===2){onWindowChange({...windowState,v:1,[kind]:undefined},cx);return;}
      if(event.position)this.windowDrag={kind,start:event.position,value};
    });
    const gapTip="Drag to set the column width · double-click: default";
    for(const pod of base.pods){
      if(!pod.col)continue;
      const handle=resize("colW",windowState?.colW??208).id(id+"-resize-column-"+pod.id)
        .absolute().left(inset.x-pan.x+(pod.x-24)*scale)
        .top(inset.y-pan.y+pod.y*scale).w(16*scale).h(pod.h*scale).tooltip(gapTip);
      if(this.windowGap===pod.id)handle.child(div().absolute().left(7*scale).w(2).h_full().bg(t.accent));
      clip.child(handle.on_hover((on,cx)=>{this.windowGap=on?pod.id:null;cx.notify();}));
    }
    const grip=resize("areaH",areaH).id(id+"-resize-area").flex().h(12).w_full().items_center().justify_center()
      .tooltip("Drag to resize the graph · double-click: fit the content")
      .child(div().w(36).h(3).rounded(2).bg(t.dim));
    const cancel=cx=>{cancelNode(cx);if(this.windowDrag){this.windowDrag=null;this.windowResize=null;cx.notify();}};
    const topRow=h_flex().w_full().child(clip);
    let bottomStrip=null;
    for(const axis of ["x","y"]){
      const limit=geometry.max[axis];
      if(!limit)continue;
      const horizontal=axis==="x",length=(horizontal?viewport.width:viewport.height)-8;
      const thumb=Math.max(18,length*length/(length+limit));
      const travel=Math.max(1,length-thumb),offset=pan[axis]*travel/limit;
      const track=div().id(id+"-scroll-track-"+axis).relative()
        .w(horizontal?viewport.width:strip).h(horizontal?strip:viewport.height);
      const bar=horizontal?placed(4+offset,3,thumb,4):placed(3,4+offset,4,thumb);
      track.child(bar.id(id+"-scroll-"+axis).rounded(2).bg(t.dim).on_mouse_down("left",(event,cx)=>{
        cx.stop_propagation?.();
        if(event.position)this.windowDrag={kind:"scroll",axis,start:event.position,pan,value:limit/travel};
      }));
      if(horizontal)bottomStrip=track;
      else topRow.child(track);
    }
    const move=(event,cx)=>{
      if(event.position&&event.local_position)this.viewportOrigin={
        x:event.position.x-event.local_position.x,y:event.position.y-event.local_position.y,
      };
      if(this.nodeDrag){moveNode(event,cx);return;}
      if(this.hoverUntilMove&&event.position&&
          (event.position.x!==this.hoverUntilMove.x||event.position.y!==this.hoverUntilMove.y)){
        this.hoverUntilMove=null;cx.notify();
      }
      const drag=this.windowDrag;
      if(!drag||!event.position)return;
      const x=event.position.x-drag.start.x,y=event.position.y-drag.start.y;
      if(!drag.moved&&Math.hypot(x,y)<4)return;
      drag.moved=true;
      if(drag.kind==="scroll"){
        const next={...drag.pan,[drag.axis]:drag.pan[drag.axis]+(drag.axis==="x"?x:y)*drag.value};
        this.pan=graphWindowGeometry(viewport,{width:base.width,height:base.height},zoom,next).pan;
        cx.notify();
      }else if(drag.kind==="pan"){
        this.pan=graphWindowGeometry(viewport,{width:base.width,height:base.height},zoom,{x:drag.pan.x-x,y:drag.pan.y-y}).pan;
        cx.notify();
      }else{
        const value=drag.kind==="areaH"?Math.min(Math.max(200,pageHeight??1000),drag.value+y):drag.value+x/scale;
        this.windowResize={...windowState,v:1,[drag.kind]:value};cx.notify();
      }
    };
    const end=(_event,cx)=>{
      if(this.nodeDrag){dropNode(cx);return;}
      this.windowDrag=null;
      if(this.windowResize){const next=this.windowResize;this.windowResize=null;onWindowChange(next,cx);}
    };
    const frame=v_flex().id(id+"-window").w_full()
      .on_size_change((size,cx)=>this.resize(size,cx))
      .child(topRow).when(Boolean(bottomStrip),e=>e.child(bottomStrip)).child(grip)
      .on_mouse_down_out((_event,cx)=>cancel(cx))
      .on_mouse_down("right",(_event,cx)=>cancel(cx))
      .on_mouse_down("middle",(_event,cx)=>cancel(cx));
    if(typeof frame.on_window_mouse_move==="function"&&typeof frame.on_window_mouse_up==="function"){
      frame.on_window_mouse_move((event,cx)=>{
        if(this.nodeDrag&&event.pressed_button!=="left"){cancelNode(cx);return;}
        move(event,cx);
      }).on_window_mouse_up("left",end);
    }else if(typeof frame.on_mouse_move==="function"&&typeof frame.on_mouse_up==="function"){
      frame.on_mouse_move(move).on_mouse_up("left",end)
        .on_hover((on,cx)=>{
          if(on)return;
          if(this.nodeDrag?.moved&&!this.dragLeaveTip){
            this.dragLeaveTip=true;cancelNode(cx,"Drag inside the graph");
          }
          cancel(cx);
        });
    }
    return frame;
  }

  seatPanel(t,graph,layout,seat,{id,assets,running,nativeInk,work,workRows,open,menu,select,closePanel}){
    const panelId=id+"-panel",lid=seat.lid;
    const incoming=new Map(),watchers=new Map(),outgoing=new Set();
    const toSeat=ref=>layout.ent[ref]?.lid;
    for(const edge of graph.edges){
      const from=toSeat(edge.from),to=toSeat(edge.to);
      if(!from||!to||from===to)continue;
      if(edge.kind==="can_observe"&&to===lid)watchers.set(from,{lid:from,kind:"watch"});
      if(edge.kind!=="delegates_to"&&edge.kind!=="spawned_by")continue;
      if(from===lid)outgoing.add(to);
      if(to===lid){
        const leads=layout.headings.some(heading=>heading.source===from&&heading.covered.has(lid));
        incoming.set(from,{lid:from,kind:leads?"delegates":"link"});
      }
    }
    const workFrom=new Map();
    for(const line of work){
      if(line.source===lid)outgoing.add(line.target);
      if(line.target!==lid)continue;
      workFrom.set(line.source,line);
      if(!incoming.has(line.source))incoming.set(line.source,{lid:line.source,kind:"link"});
    }
    const tasks=running?graphWorkForSeat(workRows,seat).map(task=>singleLineText(task.summary??"Task")||"Task"):[];
    const firstTask=tasks.length?[...tasks[0]]:[];
    const taskPreview=firstTask.length>22?firstTask.slice(0,21).join("")+"…":firstTask.join("");
    const byName=(a,b)=>a.lid.localeCompare(b.lid);
    const senders=[...incoming.values()].sort((a,b)=>Number(b.kind==="delegates")-Number(a.kind==="delegates")||byName(a,b));
    const watching=[...watchers.values()].sort(byName);
    const statusOf=entry=>entry.status??seatStatus(entry.node??{});
    const mark=entry=>statusMarkElement({div,svg},t,statusOf(entry),{iconOf:name=>`${assets}/${name}.svg`});
    const link=(text,choose)=>div().text_size(11.5).text_color(t.accent).cursor_pointer()
      .on_click((_event,cx)=>{cx.stop_propagation?.();choose(cx);}).child(text);
    const card=v_flex().id(panelId+"-seat").gap(8).p(12).rounded(6).bg(t.raised).border_1().border_color(t.border)
      .child(h_flex().gap(6).items_center().when(running,e=>e.child(mark(seat))).child(div().text_size(14).font_semibold().child(lid)))
      .child(div().text_size(11.5).text_color(t.dim).child([...new Set([seat.pod.label??seat.pod.id,statusWord(seat.runtime??"?","runtime"),
        running?statusLook(statusOf(seat)).word:null].filter(Boolean))].join(" · ")))
      .child(h_flex().gap(5).flex_wrap().items_center().child(div().text_size(11.5).text_color(t.dim).child("sends to:"))
        .children(outgoing.size?[...outgoing].sort().map(peer=>link(peer,cx=>select(peer,cx))):[div().text_size(11.5).text_color(t.dim).child("nobody")]))
      .when(running,e=>e.child(div().text_size(11.5).text_color(tasks.length?t.ansi2:t.dim)
        .tooltip(tasks.join("\n"))
        .child(tasks.length?`open tasks: ${tasks.length} · ${taskPreview}${tasks.length>1?` +${tasks.length-1}`:""}`:"open tasks: none")))
      .on_mouse_down("right",(_event,cx)=>{cx.stop_propagation?.();if(running)menu?.(seat);});
    if(running&&open)card.child(link("Open seat page",()=>open(seat)).id(panelId+"-open-seat"));

    const visible=(side,items)=>items.length>8&&!this.expandedRelations.has(side)?items.slice(0,7):items;
    const countRows=(side,items)=>visible(side,items).length+Number(items.length>8&&!this.expandedRelations.has(side));
    const list=(side,title,items)=>{
      const shown=visible(side,items);
      return v_flex().gap(4).child(div().text_size(11.5).text_color(t.muted).child(title))
        .when(!shown.length,e=>e.child(div().text_size(11.5).text_color(t.dim).child("nobody")))
        .children(shown.map(item=>h_flex().id(`${panelId}-${side}-${item.lid}`).h(26).gap(5).px(6).items_center().rounded(4).bg(t.raised)
          .when(running,e=>e.child(mark(layout.ent[item.lid])))
          .child(div().flex_1().min_w(0).truncate().text_size(11.5).child(item.lid))
          .child(item.kind==="watch"?svg(`${assets}/rig-follow.svg`).size(11).text_color(t.dim):
            div().text_size(10.5).text_color(item.kind==="delegates"?t.muted:t.accent).child(item.kind))))
        .when(shown.length<items.length,e=>e.child(link(`+${items.length-shown.length} more`,cx=>{
          this.expandedRelations.add(side);cx.notify();
        }).id(`${panelId}-${side}-more`)));
    };
    const header=h_flex().w_full().px(12).py(8).gap(10).items_center()
      .child(link("← Back to graph",closePanel))
      .child(div().flex_1())
      .child(div().text_size(11).text_color(t.dim).child("Esc closes · ← → next seat"));
    const panel=v_flex().id(panelId).w_full().rounded(8).border_1().border_color(t.border).child(header);
    if(this.width<520)return panel.child(v_flex().gap(12).px(12).pb(12).child(card)
      .child(list("send","gives it work",senders)).child(list("watch","watches it",watching)));

    const width=Math.min(this.width,860),sideWidth=Math.min(170,Math.floor((width-304)/2));
    const left=12,right=width-sideWidth-12;
    const cardW=Math.min(300,width-2*(sideWidth+48)),cardX=(width-cardW)/2,cardY=38;
    const height=40+30*Math.max(countRows("send",senders),countRows("watch",watching));
    // The center card stays in flow, so its wrapped content can grow the scene beyond the side lists.
    const scene=v_flex().id(panelId+"-scene").relative().w(width).flex_none().min_h(height).pt(cardY).pb(12).items_center();
    const breathing=placed(0,0,width,height);
    let hasPulse=false;
    for(const [side,items] of [["send",visible("send",senders)],["watch",visible("watch",watching)]]){
      for(const [index,item] of items.entries()){
        const isWatcher=side==="watch",line=isWatcher?null:workFrom.get(item.lid);
        const rowY=31+index*30,portY=cardY+24+index*60/Math.max(1,items.length);
        const x1=isWatcher?cardX+cardW:left+sideWidth,x2=isWatcher?right:cardX;
        const mid=Math.round(x1+(x2-x1)*(.25+.5*(index+1)/(items.length+1)));
        const points=isWatcher?[[x1,portY],[mid,portY],[mid,rowY],[x2,rowY]]:[[x1,rowY],[mid,rowY],[mid,portY],[x2,portY]];
        const color=isWatcher?t.dim:line?t[line.color]:item.kind==="delegates"?t.muted:t.accent;
        const paint=line?.pulse?breathing:scene;
        if(line?.pulse)hasPulse=true;
        if(isWatcher){
          if(nativeInk)for(const [x,y] of panelCurve(points[0],points.at(-1)))paint.child(placed(x,y,1.25,1.25).rounded(1).bg(color));
          else for(let i=1;i<points.length;i++){
            const [x,y]=points[i-1],[endX,endY]=points[i],length=distance(points[i-1],points[i]);
            for(let step=0;step<length;step+=5)paint.child(placed(x+Math.sign(endX-x)*step,y+Math.sign(endY-y)*step,1.25,1.25).rounded(1).bg(color));
          }
        }else{
          const fallback=graphPathElements(points,"delegates_to",t,assets,{color,width:line?2:1.4,dashed:line?.dashed??false});
          if(nativeInk&&!line?.dashed){
            const curve=panelCurve(points[0],[x2-6,portY]);
            paint.child(window.paint_path(strokePath(curve,line?2:1.4),color).absolute().inset_0()).child(fallback.at(-1));
          }else paint.children(fallback);
        }
      }
    }
    if(hasPulse)scene.child(typeof breathing.loop==="function"?breathing.loop("opacity",WORK_PULSE):breathing);
    scene.child(div().absolute().left(left).top(0).w(sideWidth).child(list("send","gives it work",senders)))
      .child(div().w(cardW).child(card))
      .child(div().absolute().left(right).top(0).w(sideWidth).child(list("watch","watches it",watching)));
    return panel.child(h_flex().w_full().justify_center().child(scene));
  }
}
