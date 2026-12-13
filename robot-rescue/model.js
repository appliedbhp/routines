/* Robot Rescue: deterministic rules, no timers or penalties for supports. */
(function(root){
const moves={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
const missions=[
 {name:'First rescue',obstacle:'rock',tip:'Remember two jobs: reach Pip, then bring Pip to the barn. Keep the checklist open if it helps.',size:[5,4],start:[0,2],walls:[[2,0],[2,1]],goals:[{at:[3,2],icon:'🐣',name:'Find Pip'},{at:[4,3],icon:'🏠',name:'Bring Pip to the barn'}]},
 {name:'Power up',obstacle:'fence',tip:'First collect a battery, then find Pip, then head to the barn. Say the jobs aloud or use your checklist.',size:[5,4],start:[0,3],walls:[[1,2],[2,2],[3,2]],goals:[{at:[0,1],icon:'🔋',name:'Collect the battery'},{at:[3,1],icon:'🐣',name:'Find Pip'},{at:[4,3],icon:'🏠',name:'Bring Pip to the barn'}]},
 {name:'Around the garden',obstacle:'tree',tip:'A tree blocks the direct route. Make a plan, try it, and change it when you need to.',size:[6,5],start:[0,4],walls:[[2,4],[2,3],[2,2],[4,1],[4,2]],goals:[{at:[1,1],icon:'🔋',name:'Collect the battery'},{at:[3,3],icon:'🐣',name:'Find Pip'},{at:[5,4],icon:'🏠',name:'Bring Pip to the barn'}]},
 {name:'Signal station',obstacle:'mountain',tip:'There are three jobs to keep track of. A visible checklist can hold the plan for you.',size:[6,5],start:[0,4],walls:[[1,3],[2,3],[3,3],[3,1],[4,1]],goals:[{at:[1,1],icon:'📡',name:'Turn on the signal'},{at:[4,2],icon:'🐣',name:'Find Pip'},{at:[5,4],icon:'🏠',name:'Bring Pip to the barn'}]},
 {name:'Supply delivery',obstacle:'fallen log',tip:'Try planning one job at a time. Use Next move whenever you want a reminder.',size:[6,5],start:[0,0],walls:[[2,0],[2,1],[2,2],[4,3],[4,4]],goals:[{at:[1,3],icon:'🔋',name:'Collect the battery'},{at:[3,1],icon:'🧰',name:'Pick up the repair kit'},{at:[5,2],icon:'🐣',name:'Help Pip'},{at:[5,4],icon:'🏠',name:'Bring Pip to the barn'}]},
 {name:'Rescue team',obstacle:'volcano',tip:'Use any combination of supports. Finishing together counts just as much as finishing alone.',size:[6,5],start:[0,4],walls:[[1,1],[1,2],[3,3],[4,3],[4,1]],goals:[{at:[0,0],icon:'📡',name:'Turn on the signal'},{at:[2,2],icon:'🧰',name:'Pick up the repair kit'},{at:[5,0],icon:'🐣',name:'Help Pip'},{at:[5,4],icon:'🏠',name:'Bring Pip to the barn'}]}
];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function initial(m){return {at:[...m.start],done:0};}
function move(m,state,direction){
 if(state.done>=m.goals.length)return {state,blocked:false,message:"Rescue complete!"};
 const d=moves[direction];if(!d)return {state,blocked:true,message:'Choose an arrow.'};
 const at=[state.at[0]+d[0],state.at[1]+d[1]];
 if(at[0]<0||at[1]<0||at[0]>=m.size[0]||at[1]>=m.size[1] )return {state,blocked:true,message:'That way is blocked. Change the plan or ask for the next move.'};
 if(m.walls.some(w=>same(w,at)))return {state,blocked:true,message:'A '+m.obstacle+' blocks the way. Plan a route around it or ask for the next move.'};
 const goal=m.goals[state.done],done=state.done+(goal&&same(at,goal.at)?1:0);
 return {state:{at,done},blocked:false,message:done>state.done?goal.name+' — done!':m.goals.some(g=>same(g.at,at))?'Follow the checklist order. Next: '+goal.name:''};
}
function route(m,state){
 const goal=m.goals[state.done];if(!goal)return [];
 const queue=[{at:state.at,path:[]}],seen=new Set([state.at.join(',')]);
 while(queue.length){const current=queue.shift();if(same(current.at,goal.at))return current.path;
 for(const direction of Object.keys(moves)){const result=move(m,{at:current.at,done:state.done},direction);const key=result.state.at.join(',');if(!result.blocked&&!seen.has(key)){seen.add(key);queue.push({at:result.state.at,path:[...current.path,direction]});}}
 }return [];
}
function simulate(m,plan){let state=initial(m);for(const direction of plan){const result=move(m,state,direction);if(result.blocked)return {...result};state=result.state;}return {state,blocked:false};}
const api={moves,missions,initial,move,route,simulate,same};root.RobotRescue=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
