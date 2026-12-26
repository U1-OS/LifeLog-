// Short summaries of Pregnancy, Birth and Baby's week-by-week guides, checked December 2026.
const weekPage='https://www.pregnancybirthbaby.org.au/pregnancy/pregnancy-stages/pregnancy-at-week-';
const overview='https://www.pregnancybirthbaby.org.au/pregnancy/pregnancy-stages/pregnancy-week-by-week';

const highlights={
  5:['The brain and spinal column are starting to form.','The heart usually starts beating around now.'],
  6:['The jaw and eyes are starting to develop.','Small buds appear that will become arms and legs.'],
  7:['Nostrils and lips have formed, and the brain is developing rapidly.','Your baby lies inside a fluid-filled amniotic sac.'],
  8:['Hands are forming at the ends of the arm buds, and fingers are starting to grow.','The inner ear and tongue are developing.'],
  9:['Tiny muscles now let your baby move around.','The mouth and tongue are forming, including the first taste buds.'],
  10:['Your baby has arms, legs, and tiny fingers and toes.','The heart has four separate chambers.'],
  11:['Muscles and nerves are starting to work together, so an ultrasound may show small movements.','Bones are starting to harden.'],
  12:['The organs, muscles, limbs and bones are all in place.','Your baby is swallowing amniotic fluid.'],
  13:['Your baby can move their arms and legs, suck their thumb and make a fist.','The vocal cords are beginning to develop.'],
  14:['Reflexes are working: hands and feet would curl if touched.','Tiny nails are beginning to grow.'],
  15:['The bones in the ears are developing, so your baby is starting to hear.','A fine, soft hair called lanugo begins to cover the body.'],
  16:['All of the joints are working, including tiny fingers and toes.','The umbilical cord is fully formed.'],
  17:['Taste buds can tell sweet from bitter.','Lines on the fingers will become unique fingerprints.'],
  18:['Your baby can yawn and hiccup.','You may notice the first small flutters, or not for another couple of weeks.'],
  19:['A white, sticky coating called vernix is starting to protect the skin.','Your baby has clear waking and sleeping cycles.'],
  20:['Cartilage throughout the body is turning into bone.','Your baby can hear sounds from outside the uterus.'],
  21:['Arms and legs look more in proportion to the body.','Most people first feel movement between 16 and 24 weeks.'],
  22:['Your baby has eyelashes, and nails reach the ends of the fingers.','Movements become stronger as muscles mature.'],
  23:['Your baby is practising breathing movements.','They will come to know the sound of your heartbeat and voice.'],
  24:['Eyes respond to light, and taste buds are becoming more sensitive.','Your baby can hear sounds from outside the uterus.'],
  25:['The eyelids open for the first time around now.','The brain, lungs and digestive system have formed and keep maturing.'],
  26:['Your baby can suck, see, hear and taste.','They start to put on more fat and muscle.'],
  27:['Muscles have developed and the body is well proportioned.','Your baby will put on a lot of weight in the next month.'],
  28:['Your baby can recognise familiar voices, including yours.','They may startle at loud noises or get the hiccups.'],
  29:['Your baby is practising breathing in a more regular rhythm.','The eyelids can open, and eyelashes have grown.'],
  30:['Fat stores are smoothing out wrinkles in the skin.','Fine body hair is disappearing while hair on the head grows.'],
  31:['Your baby’s eyes can open and focus.','They can hear sounds outside the uterus, so you may like to talk or play music.'],
  32:['Most babies are head-down by now, although some turn later.','Space is tighter, but your baby should still move in their usual pattern.'],
  33:['Your baby can suck and swallow, and is still learning to coordinate the two.','Iron is being stored in the liver for after birth.'],
  34:['Bones are getting harder, while the skull stays flexible for birth.','The immune system is developing.'],
  35:['The kidneys are now mature.','Your baby is snug, but should keep moving in their normal pattern.'],
  36:['Your baby is curled up tightly and getting ready to be born.','In a first pregnancy, the head has often moved down into the pelvis.'],
  37:['Your baby is now considered full term, with mature lungs.','They can grip firmly with their hand.'],
  38:['Most of the fine lanugo hair has gone.','Creamy vernix is probably still protecting the skin.'],
  39:['The brain is growing very quickly.','Weight gain will probably slow as birth gets close.'],
  40:['Every part of your baby is well developed.','The skull bones stay a little soft so they can fit through the birth canal.'],
};

export function weekHighlight(week){
  const points=highlights[week];
  if(points)return {points,sourceUrl:weekPage+week,sourceName:'Read week '+week+' at Pregnancy, Birth and Baby'};
  return {
    points:week<5?
      ['Pregnancy is dated from the first day of the last period, so the first weeks begin before conception.']:
      ['Many babies arrive after their estimated date. Your maternity team will talk with you about extra checks and next steps.'],
    sourceUrl:overview,
    sourceName:'Week-by-week guide at Pregnancy, Birth and Baby',
  };
}
