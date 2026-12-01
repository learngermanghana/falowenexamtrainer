import {START,MISSIONS,newGame,moveCity,completeAnswer,restoreCity,arrived,cityRouteHint} from "./falowenCity";

test("all three missions are reachable by their exact German directions and require correct answers",()=>{
 let s=newGame();
 expect(s.position).toEqual(START);
 expect(moveCity(moveCity(s,-1,0),0,-1).position).toEqual([2,2]);
 expect(moveCity(s,3,0)).toBe(s);
 expect(completeAnswer(s,0)).toBe(s);
 const routes=[[[-1,0,3],[0,-1,2]],[[1,0,6]],[[0,1,4],[-1,0,6]]];
 for(let i=0;i<routes.length;i++){
  for(const [dx,dy,n] of routes[i])for(let j=0;j<n;j++)s=moveCity(s,dx,dy);
  expect(arrived(s)).toBe(true);
  expect(moveCity(s,0,1)).toBe(s);
  for(const q of MISSIONS[i].questions){
   expect(completeAnswer(s,(q.correct+1)%3)).toBe(s);
   s=completeAnswer(s,q.correct);
  }
  expect(s.mission).toBe(i+1);expect(s.best).toBe(i+1);
  expect(restoreCity(JSON.stringify(s))).toEqual(s);
 }
 expect(completeAnswer(s,0)).toBe(s);
 expect(moveCity(s,0,1)).toBe(s);
 const replay={...newGame(),best:s.best};
 expect(restoreCity(JSON.stringify(replay)).best).toBe(3);
});
test("invalid or tampered browser state falls back safely",()=>{
 for(const value of [null,"not json",JSON.stringify({position:[1,1],mission:0,question:0,best:0}),JSON.stringify({position:[3,2],mission:99,question:0,best:99}),JSON.stringify({position:[3,2],mission:0,question:1,best:0})])expect(restoreCity(value)).toEqual(newGame());
});

test("route hint always leads from current location to the target, including detours",()=>{
 for(let mission=0;mission<MISSIONS.length;mission++)for(let x=0;x<7;x++)for(let y=0;y<5;y++){
  const state={position:[x,y],mission,question:0,best:mission};
  if(!((x%3===0)||(y%2===0)))continue;
  let s=state;
  for(const step of cityRouteHint(s)){
   const [nx,ny]=step.position;
   const next=moveCity(s,nx-s.position[0],ny-s.position[1]);
   expect(next).not.toBe(s);
   expect(next.position).toEqual(step.position);
   s=next;
  }
  expect(arrived(s)).toBe(true);
 }
 expect(cityRouteHint({...newGame(),mission:3})).toEqual([]);
});
