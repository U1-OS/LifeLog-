export const PREFERENCE_LIMIT=600;
export const BAG_ITEM_LIMIT=60;
export const CUSTOM_ITEMS_LIMIT=40;

export const preferenceFields=[
  ['support','People I would like with me'],
  ['comfort','Comfort and environment preferences'],
  ['communication','How I would like choices explained'],
  ['pain','Pain relief I would like to discuss'],
  ['afterBirth','After-birth wishes to discuss'],
];

// Based on the Pregnancy, Birth and Baby birth bag checklist.
export const BAG_SOURCE='https://www.pregnancybirthbaby.org.au/what-to-take-to-hospital-checklist';
export const bagGroups=[
  {id:'parent',title:'For the birthing parent',items:[
    ['documents','Identification, Medicare card and care documents'],
    ['clothes','Comfortable, loose clothes'],
    ['underwear','Maternity pads and underwear'],
    ['toiletries','Toiletries, glasses and lip balm'],
    ['charger','Phone charger'],
  ]},
  {id:'baby',title:'For the baby',items:[
    ['outfits','A few outfits, with a hat and socks'],
    ['nappies','Nappies and wipes'],
    ['blankets','Blankets'],
    ['restraint','Approved car restraint, fitted and checked'],
  ]},
  {id:'support',title:'For a support person',items:[
    ['contacts','Contact list'],
    ['change','Change of clothes and toiletries'],
    ['snacks','Snacks and some cash'],
  ]},
];
export const bagGroupIds=bagGroups.map(group=>group.id);
export const defaultItemIds=bagGroups.flatMap(group=>group.items.map(([id])=>group.id+'-'+id));

// Saved plans can come from a restored backup, so read them defensively.
export function readBirthPlan(profile){
  const plan=profile?.birthPlan;
  const preferences={};
  for(const [key] of preferenceFields){
    const text=plan?.preferences?.[key];
    preferences[key]=typeof text==='string'?text:'';
  }
  const custom=(Array.isArray(plan?.custom)?plan.custom:[]).filter(item=>
    typeof item?.id==='string'&&typeof item.label==='string'&&bagGroupIds.includes(item.group));
  const packed=new Set(Array.isArray(plan?.packed)?plan.packed.filter(id=>typeof id==='string'):[]);
  const groups=bagGroups.map(group=>({
    id:group.id,
    title:group.title,
    items:[
      ...group.items.map(([id,label])=>({id:group.id+'-'+id,label})),
      ...custom.filter(item=>item.group===group.id).map(({id,label})=>({id,label,custom:true})),
    ].map(item=>({...item,packed:packed.has(item.id)})),
  }));
  const items=groups.flatMap(group=>group.items);
  return {preferences,groups,total:items.length,packedCount:items.filter(item=>item.packed).length};
}
