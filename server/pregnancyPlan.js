import {randomUUID} from 'node:crypto';
import {choice,fail,fields,str} from './validation.js';
import {BAG_ITEM_LIMIT,CUSTOM_ITEMS_LIMIT,PREFERENCE_LIMIT,bagGroupIds,defaultItemIds,preferenceFields} from '../src/birthPlan.js';

const preferenceKeys=preferenceFields.map(([key])=>key);

function multiline(value){
  if(typeof value!=='string'||value.length>PREFERENCE_LIMIT)fail(400,'Enter plain text within the field limit.');
  return value.replaceAll('\r\n','\n').split('\n').map(line=>str(line,PREFERENCE_LIMIT,0)).join('\n').trim();
}

// Each request changes one thing, so two caregivers can edit the plan at the same time.
export function updateBirthPlan(body,profile){
  fields(body,['profile','preference','pack','addItem','removeItem']);
  if(profile.kind!=='pregnancy')fail(400,'Select a pregnancy profile to save a birth plan.');
  const changes=['preference','pack','addItem','removeItem'].filter(key=>body[key]!==undefined);
  if(changes.length!==1)fail(400,'Change one part of the birth plan at a time.');
  const saved=profile.birthPlan??{};
  const plan={
    preferences:{...saved.preferences},
    packed:Array.isArray(saved.packed)?saved.packed:[],
    custom:Array.isArray(saved.custom)?saved.custom:[],
  };

  if(body.preference!==undefined){
    fields(body.preference,['key','text']);
    plan.preferences[choice(body.preference.key,preferenceKeys)]=multiline(body.preference.text);
  }else if(body.pack!==undefined){
    fields(body.pack,['id','packed']);
    const id=choice(body.pack.id,[...defaultItemIds,...plan.custom.map(item=>item.id)]);
    if(typeof body.pack.packed!=='boolean')fail(400,'Choose packed or not packed.');
    plan.packed=plan.packed.filter(item=>item!==id);
    if(body.pack.packed)plan.packed.push(id);
  }else if(body.addItem!==undefined){
    fields(body.addItem,['group','label']);
    if(plan.custom.length>=CUSTOM_ITEMS_LIMIT)fail(400,'The bag list is full. Remove an item first.');
    plan.custom=[...plan.custom,{
      id:randomUUID(),
      group:choice(body.addItem.group,bagGroupIds),
      label:str(body.addItem.label,BAG_ITEM_LIMIT),
    }];
  }else{
    const id=choice(body.removeItem,plan.custom.map(item=>item.id));
    plan.custom=plan.custom.filter(item=>item.id!==id);
    plan.packed=plan.packed.filter(item=>item!==id);
  }
  profile.birthPlan=plan;
}
