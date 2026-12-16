// Use the same completion point for the mesh and the audible lock.
// Parts that have already landed stay put when the teacher changes speed.
const unit=x=>Math.max(0,Math.min(1,x))
export function placement(index,count,{progress,travel,fast},seated){
 if(index<seated||progress>=1)return 1
 const first=(fast?fast.start:progress)*(count-1+(fast?fast.travel:travel))
 const ahead=unit((first-index)/(fast?fast.travel:travel))
 if(!fast)return ahead
 const launch=unit((index-first)/Math.max(1,count-first))*.81
 return ahead+(1-ahead)*unit((fast.done-launch)/.19)
}
