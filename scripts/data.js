export const STATS = [
  "Acceleration", "Top Speed", "Reaction Time", "Stamina", "Endurance",
  "Agility", "Balance", "Strength", "Jump Power", "Coordination",
  "Technique", "Focus", "Composure", "Adaptability", "Recovery"
];

const makeAthlete = (id, name, species, clubId, values, potential, trait, secondTrait, preferredEvents, habitat, bio, objective, rivalId, stage) => ({
  id, name, species, clubId, potential, trait, secondTrait, preferredEvents,
  habitat, bio, objective, rivalId, stage,
  developmentRate: 0.78 + (potential / 100) * 0.34,
  baseStats: Object.fromEntries(STATS.map((stat, index) => [stat, values[index]]))
});

export const ATHLETES = [
  makeAthlete("jett-hopper", "Jett Hopper", "Grasshopper", "canopy", [91,84,82,74,68,90,79,57,96,82,72,76,78,83,80], 94, "Fast Starter", "Explosive Finisher", ["dash100","longJump","hurdles"], "The Upper Meadow", "A fearless leaper who turned a village field into a proving ground. Jett attacks the first half of every race and loves a crowd.", "Become the first grasshopper to hold three event records.", "pip-ricochet", "Rising star"),
  makeAthlete("atlas-ironbound", "Atlas Ironbound", "Rhinoceros beetle", "burrow", [48,57,64,90,88,45,94,99,91,68,76,81,92,77,86], 91, "Natural Talent", "Big Occasion Performer", ["longJump","highJump","run400"], "The Rootworks", "A powerful, thoughtful champion who treats every attempt like a craft. Atlas rarely rushes and is at his best when the pressure is highest.", "Win the Grand Insect Olympic title for the Burrow.", "rollie-stone", "Prime"),
  makeAthlete("skye-vesper", "Skye Vesper", "Dragonfly", "meadow", [84,94,88,73,75,98,86,48,70,97,89,83,80,91,78], 96, "Technical Specialist", "Consistent Performer", ["hurdles","dash100","dash200"], "The Reedwater Reach", "A fluid, precise competitor whose transitions are almost effortless. Skye studies every course and makes difficult movement look simple.", "Own the sprint and hurdle programme in the same season.", "iris-glint", "Prime"),
  makeAthlete("mara-march", "Mara March", "Ant", "burrow", [64,65,80,96,99,62,82,61,58,78,88,91,93,90,96], 92, "Mentally Tough", "Quick Learner", ["run400","dash200","hurdles"], "The Colony Steps", "A relentless distance specialist known for pacing and discipline. Mara is a quiet leader whose best performances arrive late in demanding races.", "Set a 400cm record that stands for a generation.", "rex-rumble", "Prime"),
  makeAthlete("pip-ricochet", "Pip Ricochet", "Flea", "twilight", [99,78,91,57,52,94,58,42,100,72,61,68,74,84,82], 95, "Unpredictable", "Natural Talent", ["longJump","dash100","highJump"], "The Clover Patch", "A tiny powerhouse who believes every problem can be solved with one more spring. Pip is spectacular when timing and confidence align.", "Turn natural jumping talent into a major championship medal.", "jett-hopper", "Rising star"),
  makeAthlete("sable-vane", "Sable Vane", "Praying mantis", "canopy", [59,67,78,72,70,91,96,73,81,95,99,98,94,89,84], 93, "Technical Specialist", "Mentally Tough", ["highJump","hurdles","longJump"], "The Fern Pavilion", "A meticulous technician with exceptional balance. Sable is calm in competition and has a reputation for making the hardest movement look repeatable.", "Become the most complete technical athlete on the circuit.", "kato-leaf", "Prime"),
  makeAthlete("finn-chirp", "Finn Chirp", "Cricket", "twilight", [77,81,72,87,82,79,78,59,83,84,77,71,66,80,78], 88, "Late Bloomer", "Competitive Rival", ["dash200","run400","longJump"], "The Evening Grasslands", "A cheerful all-rounder whose confidence grows with every start. Finn has worked hard to turn raw spring into a reliable competitive weapon.", "Break into the top three in a major final.", "echo-summers", "Developing"),
  makeAthlete("dash-rook", "Dash Rook", "Tiger beetle", "meadow", [94,99,96,70,66,90,74,63,68,86,81,82,87,85,76], 97, "Fast Starter", "Consistent Performer", ["dash100","dash200","hurdles"], "The Sunlit Track", "The circuit's most direct sprint specialist. Dash is fiercely competitive, meticulously prepared and happiest when a record is within reach.", "Become the fastest athlete in Insect Olympics history.", "skye-vesper", "Prime"),
  makeAthlete("lumi-spark", "Lumi Spark", "Firefly", "canopy", [72,75,79,78,80,91,84,54,76,93,91,90,96,98,92], 91, "Big Occasion Performer", "Adaptable", ["hurdles","highJump","dash200"], "The Lantern Marsh", "A composed performer who thrives in unfamiliar venues. Lumi's late-race judgement and elegant technique have won a loyal following.", "Deliver a defining performance under Olympic lights.", "nocturne-vale", "Prime"),
  makeAthlete("rollie-stone", "Rollie Stone", "Dung beetle", "burrow", [54,60,67,92,94,48,97,95,88,66,79,86,89,84,90], 89, "Consistent Performer", "Mentally Tough", ["longJump","highJump","run400"], "The Meadow Downs", "A compact strength athlete with superb stability. Rollie is patient, durable and rarely lets one poor attempt affect the next.", "Win a club title and prove power belongs in every event.", "atlas-ironbound", "Veteran"),
  makeAthlete("iris-glint", "Iris Glint", "Damselfly", "meadow", [80,88,86,72,76,97,92,43,73,98,94,87,88,93,83], 94, "Quick Learner", "Technical Specialist", ["hurdles","dash200","highJump"], "The Willow Pools", "A graceful mover with rare coordination. Iris has developed quickly and is beginning to challenge the established names in technical events.", "Win a first senior international medal.", "skye-vesper", "Rising star"),
  makeAthlete("rex-rumble", "Rex Rumble", "Cockroach", "burrow", [73,77,76,94,97,70,83,68,65,72,75,74,90,99,98], 90, "Unpredictable", "Mentally Tough", ["run400","dash200","hurdles"], "The Old Drainworks", "An experienced survivor who adapts to almost anything. Rex is difficult to shake and can keep producing when opponents begin to fade.", "Reach a major final and silence the doubters.", "mara-march", "Veteran"),
  makeAthlete("vexa-stinger", "Vexa Stinger", "Wasp", "twilight", [89,92,91,66,62,88,72,67,74,89,86,88,81,82,79], 93, "Competitive Rival", "Fast Starter", ["dash100","hurdles","dash200"], "The Heather Circuit", "A sharp, outspoken sprinter who loves a head-to-head contest. Vexa combines an aggressive start with excellent competitive instincts.", "Settle the rivalry with Dash Rook on the track.", "dash-rook", "Prime"),
  makeAthlete("kato-leaf", "Kato Leaf", "Katydid", "canopy", [74,78,79,79,83,91,94,57,87,96,95,89,87,95,88], 92, "Technical Specialist", "Adaptable", ["highJump","longJump","hurdles"], "The Broadleaf Arena", "A versatile technical athlete with a patient approach. Kato thrives when conditions change and is known for thoughtful, reliable performances.", "Become the first katydid to medal in three disciplines.", "sable-vane", "Developing"),
  makeAthlete("echo-summers", "Echo Summers", "Cicada", "meadow", [67,74,90,98,96,65,72,71,67,75,82,85,88,86,91], 90, "Explosive Finisher", "Late Bloomer", ["run400","dash200","highJump"], "The Summer Canopy", "A powerful finisher whose endurance and late-race composure are becoming a serious threat. Echo's career has accelerated after a patient development period.", "Turn late-career momentum into a national title.", "finn-chirp", "Prime"),
  makeAthlete("nocturne-vale", "Nocturne Vale", "Moth", "twilight", [69,76,74,75,82,87,88,51,79,90,97,96,98,94,85], 93, "Big Occasion Performer", "Consistent Performer", ["highJump","hurdles","longJump"], "The Moonlit Conservatory", "A thoughtful specialist who performs with remarkable composure. Nocturne is a respected competitor whose best work often arrives on the biggest stage.", "Win a landmark night final beneath the Olympic canopy.", "lumi-spark", "Prime")
];

export const CLUBS = [
  {id:"canopy",name:"Canopy Athletics Union",short:"CAU",habitat:"Fern Pavilion",colour:"#83b69b",accent:"#d3b36b",motto:"Precision above the noise.",description:"A technical club built around movement, balance and intelligent preparation.",athleteIds:["jett-hopper","sable-vane","lumi-spark","kato-leaf"]},
  {id:"burrow",name:"Burrow Performance Collective",short:"BPC",habitat:"The Rootworks",colour:"#bd9871",accent:"#d6c4a5",motto:"Built on every small gain.",description:"A durable, strength-led organisation known for patient development and relentless consistency.",athleteIds:["atlas-ironbound","mara-march","rollie-stone","rex-rumble"]},
  {id:"meadow",name:"Meadowflight Sporting Club",short:"MSC",habitat:"Reedwater Reach",colour:"#8aaec1",accent:"#d7c17b",motto:"Find the cleanest line.",description:"An agile performance club with a proud sprint and technical-event tradition.",athleteIds:["skye-vesper","dash-rook","iris-glint","echo-summers"]},
  {id:"twilight",name:"Twilight Track Society",short:"TTS",habitat:"Lantern Marsh",colour:"#b29abf",accent:"#d8c083",motto:"Make the moment yours.",description:"An expressive, ambitious club that thrives on bold performances and competitive personality.",athleteIds:["pip-ricochet","finn-chirp","vexa-stinger","nocturne-vale"]}
];

export const EVENT_NAMES = {
  dash100:"100cm Dash",
  dash200:"200cm Dash",
  run400:"400cm Endurance Run",
  hurdles:"Hurdle Sprint",
  longJump:"Long Jump",
  highJump:"High Jump"
};
