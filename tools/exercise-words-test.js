// Which vow names open My gym (exercise-words.js). No browser needed: node tools/exercise-words-test.js
const W=require('../exercise-words.js'),assert=require('assert')
const YES='Run|Running|Ran 5k|Go for a run|Morning walk|Walk the dog|Excercise|EXERCISE|Work-out|working out|Push-ups|pushups|20 pull ups|Six pack|Core workout|8,000 steps|10k steps|Daily steps|Get my steps in|Spin class|Bench press|3 sets of squats|Yoga|Swimming|Jiu-jitsu|Tai chi|Stretching|Leg day|Ride my bike|Hiking|Rowing|Row 2000m|Dance practice|Climbing|Skiing|Lift weights|HIIT|PE|Table tennis|Jumped rope or skipping|Shadow boxing|Train hard|Train legs|Stay active|20 laps|Couch to 5K|Jogged|Chest press'.split('|')
const NO='Read 10 pages|Read about running|Watch football|Book gym class|Plan workouts|Buy weights|Pack gym bag|Study sport science|Run errands|Catch the train|Box breathing|Surf the web|No gym|Brain training|Tomorrow list|Brunch|Set alarm|Set goals|Meditate|Journal|Drink water|Core values|Press release|Next steps|Sleep 8 hours|Row|Actively listen|Active|Clean room|Wash dishes|Call mum|Practice piano|Growth|Prune plants|Open mail|No sugar|Floss|Take the train|Listen to hip hop'.split('|')
for(const n of YES)assert(W.test(n),'should count: '+n)
for(const n of NO)assert(!W.test(n),'should not count: '+n)
assert(W.gym('Gym')&&W.gym('Lift weights')&&W.gym('Exercise')&&W.gym('workout')&&!W.gym('Walk the dog')&&!W.gym('No gym'))
console.log('exercise words: '+(YES.length+NO.length)+' names all good')
