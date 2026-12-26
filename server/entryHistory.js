import {entry, fail, fields} from './validation.js';

export function amendEntry(path, body, family, profile, caregiver) {
  const common = ['profile','id','revision'];
  fields(body,path==='/api/entry-correct'?[...common,'at','value','detail','bottle','sleepKind','startedAt','wakes','feedBefore','sleepHealth','side','reaction']:common);
  const row = family.entries.find(item=>item.profile===profile.id&&item.id===body.id);
  if (!row) fail(404,'Care entry unavailable.');
  if (body.revision!==(row.revision??0)) fail(409,'This entry changed. Reopen it to see the latest version.');
  const history = row.history ?? [];
  if (history.length>=100) fail(400,'This entry has reached the local change history limit.');
  const previous = {at:row.at,value:row.value,detail:row.detail,bottle:row.bottle,sleepKind:row.sleepKind,startedAt:row.startedAt,wakes:row.wakes,
    feedBefore:row.feedBefore,sleepHealth:row.sleepHealth,side:row.side,lastSide:row.lastSide,reaction:row.reaction};
  let action;
  if (path==='/api/entry-correct') {
    if(row.archived)fail(409,'Restore this entry before changing it.');
    const corrected=entry({profile:profile.id,type:row.type,at:body.at,value:body.value,detail:body.detail,
      formula:row.formula,bottle:body.bottle,sleepKind:body.sleepKind,startedAt:body.startedAt,wakes:body.wakes,
      feedBefore:body.feedBefore,sleepHealth:body.sleepHealth,side:body.side,reaction:body.reaction},profile,row.by);
    if(row.formula&&corrected.bottle?.label&&corrected.bottle.label!==row.formula.label){
      fail(400,'This entry uses a confirmed nutrition label. Keep its formula name or create a new entry.');
    }
    const {at,value,detail,bottle,sleepKind,startedAt,wakes,feedBefore,sleepHealth,side,reaction}=corrected;
    const lastSide=side===row.side?row.lastSide:undefined;
    Object.assign(row,{at,value,detail,bottle,sleepKind,startedAt,wakes,feedBefore,sleepHealth,side,lastSide,reaction});
    action='Corrected';
  } else if(path==='/api/entry-undo') {
    const last=history.at(-1);
    if(row.archived||last?.action!=='Corrected')fail(409,'There is no recent correction to undo.');
    Object.assign(row,last.previous);
    action='Correction undone';
  } else if(path==='/api/entry-hide') {
    if(row.archived)fail(409,'This entry has already been removed.');
    row.archived=true;
    action='Removed from timeline';
  } else {
    if(!row.archived)fail(409,'This entry is already on the timeline.');
    row.archived=false;
    action='Restored';
  }
  history.push({action,by:caregiver,at:new Date().toISOString(),previous});
  row.history=history;
  row.revision=(row.revision??0)+1;
}
