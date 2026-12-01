import {START,MISSIONS,newGame,moveCity,completeAnswer,restoreCity,arrived} from "./falowenCity";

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
