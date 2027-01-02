// A pure, testable rule shared by the virtualized feed and scroll controls.
// One viewport must cover at least 80% of a reel before it can allocate a player.
export function visibleReelIndex(offset:number,height:number,count:number):number|null {
  if(!Number.isFinite(offset)||!Number.isFinite(height)||height<=0||count<=0)return null;
  const index=Math.round(offset/height);
  return index>=0&&index<count&&Math.abs(offset-index*height)<=height*.2+0.01?index:null;
}
export function canMountReelPlayer(index:number,visibleIndex:number|null,focused:boolean,foreground:boolean,verified:boolean):boolean {
  return focused&&foreground&&verified&&visibleIndex===index;
}
