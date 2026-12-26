// Lists the hashed build files so the service worker can save them for offline use.
export const assetList=()=>({
  name:'offline-asset-list',
  apply:'build',
  generateBundle:{
    order:'post',
    handler(_,bundle){
      const names=Object.keys(bundle).filter(name=>name.startsWith('assets/')).map(name=>name.slice('assets/'.length)).sort();
      this.emitFile({type:'asset',fileName:'assets/files.json',source:JSON.stringify(names)});
    },
  },
});
