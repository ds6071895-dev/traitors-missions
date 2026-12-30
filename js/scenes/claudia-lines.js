/* ------------------------------------------------------------------
   claudia-lines.js — everything anybody says, as data.

   The scenes hold camera and timing; none of them holds prose. That
   split is worth keeping: rewriting the show should be editing this
   file, and adding a language later should be adding a sibling to it.

   Most beats have several variants and are drawn from the run seed, so
   a second run is not a recital of the first — but a shared seed is
   still a shared night, which is the rule everywhere else in this
   codebase and there is no reason for the words to break it.

   `{name}`, `{names}`, `{pot}`, `{count}`, `{time}` and `{Time}` are
   filled by the caller. Keep her short: a take is two or three
   sentences, ten words at most each and sixteen in all (the two rules
   sets may run to twenty-two). She is the host of a show, not its
   narrator, and every second she talks is a second nobody else is
   playing. The walks between rooms (the `vista` sets) are the one place
   she may go on a little. `test/claudia-lines.test.js` holds the line.
------------------------------------------------------------------ */
const ClaudiaLines = (() => {

  const SETS = {
    "floorOpen": [
      [ "One at a time.", "Thirty seconds each. Nobody interrupts." ],
      [ "The room goes round.", "Thirty seconds. Use them." ],
      [ "One voice at a time.", "Half a minute each. Then a decision." ],
      [ "We go round.", "Thirty seconds each. Spend them well." ],
      [ "Everybody gets thirty seconds.", "Nobody gets thirty-one." ],
      [ "One speaker. Thirty seconds.", "The rest of you, watch their hands." ]
    ],
    "floorTo": [
      [ "{name}. The room is yours." ],
      [ "{name}. Go on." ],
      [ "Thirty seconds, {name}." ],
      [ "{name}. Say something worth hearing." ]
    ],
    "floorEnd": [
      [ "Time." ],
      [ "That is your thirty." ],
      [ "Enough." ]
    ],
    "exposeOpen": [
      [ "Nobody sits down.", "Not yet." ],
      [ "Nobody sit.", "This will not take long." ],
      [ "Stop there.", "All of you." ]
    ],
    "exposeTask": [
      [ "Yesterday, somebody carried poison.", "It never left their pocket." ],
      [ "A Traitor had one job yesterday.", "Nobody died of it." ],
      [ "There was poison in this castle yesterday.", "It is still in the bottle." ]
    ],
    "exposeName": [
      [ "{name}.", "You had it all day. And did nothing." ],
      [ "It was you, {name}.", "You lost your nerve." ],
      [ "{name}.", "Turn out your pocket." ]
    ],
    "exposeAfter": [
      [ "{name} was a Traitor.", "Now every one of you knows it." ],
      [ "A Traitor, handed to you for nothing.", "No vote today." ]
    ],
    "welcome": [
      [ "Welcome to my castle." ],
      [ "{count} of you. One pot.", "A castle full of secrets." ],
      [ "Enjoy the view.", "It is the last easy thing you do." ],
      [ "Hello, and welcome.", "Welcome to the castle." ],
      [ "Welcome, welcome.", "Come in. Mind the wind." ]
    ],
    "theRules": [
      [ "By day, you work. Every job fills the pot.", "A Traitor poisons in plain sight. You banish who did it." ],
      [ "Work the castle. Fill the pot.", "Somebody will be poisoned in plain sight. Find who." ],
      [ "Faithfuls, find the Traitors. Banish them.", "Traitors, poison in plain sight. Do not get caught." ]
    ],
    "roleIntro": [
      [ "Among the {count} of you, there is a Traitor." ],
      [ "One of you is a Traitor.", "Only one of you knows it." ],
      [ "Amongst you, there is a Traitor.", "Possibly sitting right next to you." ]
    ],
    "roleIntroOneOrTwo": [
      [ "Among the {count} of you, there are Traitors.", "One, or two. I will not say." ],
      [ "One of you is a Traitor.", "Perhaps two. Only they know." ],
      [ "Amongst you, there are Traitors.", "They could be anyone." ]
    ],
    "roleIntroUpToThree": [
      [ "Among the {count} of you, there are Traitors.", "One, two or three. I will not say." ],
      [ "One of you is a Traitor.", "Perhaps two. Perhaps three. Only they know." ],
      [ "Amongst you, there are Traitors.", "They could be anyone." ]
    ],
    "roleIntroMaybe": [
      [ "Among the {count} of you, there may be Traitors.", "There may be none at all." ],
      [ "Tonight there may be Traitors here.", "Or none. Trust nobody." ]
    ],
    "roleIntroTwo": [
      [ "Among the {count} of you, there are two Traitors." ],
      [ "Two of you are Traitors.", "They are about to meet." ]
    ],
    "roleIntroThree": [
      [ "Among the {count} of you, there are three Traitors." ],
      [ "Three of you are Traitors.", "They are about to meet." ]
    ],
    "traitorPartner": [
      [ "You are not alone.", "Your fellow Traitor is {name}." ],
      [ "Look for {name} tonight.", "You are in this together." ]
    ],
    "traitorPartners": [
      [ "You are not alone.", "Your fellow Traitors are {name}." ],
      [ "Look for {name} tonight.", "You are in this together." ]
    ],
    "roleFaithful": [
      [ "You are Faithful.", "Watch who hands you anything." ],
      [ "Faithful.", "Trust nobody who gets too close." ],
      [ "You are a Faithful.", "Find the Traitors. Trust nobody." ]
    ],
    "roleTraitor": [
      [ "You are a Traitor.", "Poison a Faithful before the bell. Or I expose you." ],
      [ "Traitor.", "The poison goes into a Faithful before the bell." ],
      [ "You are a Traitor.", "Poison a Faithful before the bell. Do not get caught." ]
    ],
    "toCastle": [
      [ "The castle is yours.", "In you go." ],
      [ "Up to the house.", "Your jobs are waiting." ]
    ],
    "nightFalls": [
      [ "That is the day done.", "Go to your rooms." ],
      [ "The castle is going to sleep.", "Some of you will not wake." ],
      [ "Bed.", "Lock your door. For what it is worth." ],
      [ "Goodnight, everybody.", "Sleep well. If you can." ],
      [ "Off to bed.", "Say goodnight as if you mean it." ],
      [ "That is your day.", "Candles out. Doors shut. Good luck." ],
      [ "Time for bed.", "Look at each other first. Properly." ],
      [ "Upstairs, all of you.", "Do try to be here tomorrow." ]
    ],
    /* The shield: whoever did the most jobs by the bell. It is said at
       nightfall, before anybody knows where the poison went. */
    "nightFallsShield": [
      [ "That is the day done.", "{name} did the most work. {name} is shielded tonight." ],
      [ "Bed.", "{name} worked hardest today. The poison cannot touch {name} tonight." ],
      [ "Go to your rooms.", "Tonight, the shield belongs to {name}." ]
    ],
    "nightFallsShieldYou": [
      [ "That is the day done.", "You did the most work. You are shielded tonight." ],
      [ "Bed.", "You worked hardest today. The poison cannot touch you tonight." ],
      [ "Go to your room.", "Tonight, the shield is yours." ]
    ],
    "nightFaithful": [
      [ "Your door is locked.", "Sleep, if you can." ],
      [ "Lock it. Good.", "It will not help." ],
      [ "Lock your door, Faithful.", "Sleep well. If you can." ]
    ],
    "conclaveOpen": [
      [ "Traitors.", "Only you can hear me now." ],
      [ "Sit down.", "Somebody downstairs is not waking up." ],
      [ "Good evening, Traitors.", "Who will it be tonight?" ],
      [ "Traitors. Welcome to the turret.", "It is time to decide." ]
    ],
    "conclaveRecruit": [
      [ "One cloak going spare.", "Whose door shall I knock on?" ],
      [ "I can deliver one invitation.", "Choose very carefully." ]
    ],
    "conclaveAgree": [
      [ "One of you carries it tomorrow.", "Agree on who." ]
    ],
    "conclaveDone": [
      [ "It is decided.", "Look surprised at breakfast." ],
      [ "Done.", "Sleep. You need your face tomorrow." ],
      [ "Thank you, Traitors.", "Sleep well. If you can." ]
    ],
    "murderedYou": [
      [ "That chair is yours.", "You were poisoned in the night. You may watch, not speak." ],
      [ "It was you.", "You never woke up. Watch in silence." ],
      [ "I am so sorry.", "You were murdered in the night. Watch in silence." ]
    ],
    "recruitOffer": [
      [ "Shh, {name}.", "The Traitors want you.", "Shall I tell them yes?" ],
      [ "Still awake, {name}?", "The Traitors have a cloak in your size." ],
      [ "{name}, I’ve come to tempt you.", "Will you join the Traitors?" ]
    ],
    "recruitedYou": [
      [ "You’re a Traitor.", "Practise that innocent face." ],
      [ "Welcome to the Traitors.", "Now lie through your teeth." ]
    ],
    "recruitDeclined": [
      [ "Still Faithful.", "Will you tell them at breakfast?" ],
      [ "You’ve turned them down.", "Sleep with one eye open." ]
    ],
    "recruitExpired": [
      [ "Too late.", "You stay Faithful." ]
    ],
    "recruitAccepted": [
      [ "{name} said yes.", "You’ve just made a Traitor." ],
      [ "{name} is yours.", "Try not to smile at breakfast." ]
    ],
    "recruitRefused": [
      [ "{name} said no.", "Let’s hope they keep quiet." ],
      [ "{name} turned you down.", "Awkward breakfast tomorrow." ]
    ],
    "recruitSilence": [
      [ "Not a word from {name}.", "The cloak stays here." ]
    ],
    "breakfastOpen": [
      [ "Good morning.", "Not all of you will come down." ],
      [ "Breakfast.", "Let us see who made it." ],
      [ "Morning.", "Count the chairs." ],
      [ "Come down.", "Slowly." ],
      [ "Good morning, everybody.", "Who will walk through that door?" ],
      [ "Morning, all.", "Breakfast is served. Not everybody will eat." ],
      [ "Good morning.", "The porridge is hot. The news can wait." ],
      [ "Morning.", "Listen for the footsteps. Then count them." ],
      [ "Breakfast.", "Keep your eyes on the door." ],
      [ "Good morning.", "I hope you all said a proper goodnight." ]
    ],
    "breakfastWait": [
      [ "Somebody is late." ],
      [ "Still a chair empty." ],
      [ "We wait." ]
    ],
    "breakfastAbsent": [
      [ "{name} will not be joining us.", "Poisoned. A Faithful." ],
      [ "That chair stays empty.", "{name}. Faithful. Poisoned in front of you." ],
      [ "{name} is dead.", "And {name} was Faithful." ],
      [ "Oh, my word.", "{name} was murdered in the night. A Faithful." ]
    ],
    "breakfastNobody": [
      [ "Everybody is here.", "The poison never left its bottle." ],
      [ "Nobody died.", "Somebody lost their nerve." ]
    ],
    "breakfastSomebody": [
      [ "Everybody is here.", "And yet somebody was poisoned last night." ],
      [ "Nobody died.", "But somebody was meant to." ],
      [ "Every chair is full.", "Somebody here should be dead." ]
    ],
    "breakfastShield": [
      [ "{name}.", "The poison found you. The shield held." ],
      [ "It was {name}.", "And {name} had the shield." ]
    ],
    "breakfastShieldYou": [
      [ "It was you.", "The poison found you. The shield held." ],
      [ "You were poisoned.", "And you had the shield." ]
    ],
    "vouchFell": [
      [ "Yesterday some of you swore by {name}.", "How does that feel this morning?" ],
      [ "Somebody here would have staked their life on {name}.", "Remember that." ],
      [ "{name} had friends at this table.", "I wonder who they were." ]
    ],
    "lookBeforeThrow": [
      [ "Look at them.", "Every one of them.", "Are you sure?" ],
      [ "Look around this fire.", "One wrong pouch, and they win." ],
      [ "Take your time.", "Look them in the eye." ]
    ],
    "breakfastSend": [
      [ "Eat.", "Then the round table." ],
      [ "Finish your coffee.", "The round table is waiting." ],
      [ "Bring what you saw yesterday.", "The round table, now." ],
      [ "Leave the toast.", "The round table will not wait." ],
      [ "That is breakfast.", "Now go and accuse somebody." ],
      [ "Wipe your mouths.", "Round table. Bring a name." ],
      [ "Up you get.", "You have a table, and a great deal to say." ]
    ],
    "tableOpen": [
      [ "Sit.", "Somebody here is a Traitor. Who saw something?" ],
      [ "Take your seats.", "Somebody saw something. Speak." ],
      [ "Sit down.", "Who was where? Talk." ],
      [ "Welcome to the round table.", "Somebody here is a Traitor. Discuss." ],
      [ "Please, take your seats.", "Let the round table begin." ],
      [ "Sit down, all of you.", "Nobody leaves until I hear a name." ],
      [ "Chairs in. Voices down.", "Now, who have you been watching?" ],
      [ "Here we all are.", "Who would like to ruin somebody's day?" ]
    ],
    "tableFloor": [
      [ "The floor is yours." ],
      [ "Go on, then. Talk." ],
      [ "Over to you. Be brave." ],
      [ "I will be listening. Begin." ]
    ],
    "tableOpenBody": [
      [ "Sit.", "{name} was poisoned yesterday. Who saw it?" ],
      [ "Take your seats.", "Who stood next to {name} yesterday?" ],
      [ "Sit down.", "{name} is dead. Somebody here did it." ],
      [ "Welcome to the round table.", "{name} was murdered. Somebody here did it." ],
      [ "Take your seats.", "{name} cannot speak today. So you must." ],
      [ "Sit.", "{name} let somebody get too close. Who?" ],
      [ "That chair was {name}'s.", "Would anybody like to explain it?" ]
    ],
    "tableOpenShield": [
      [ "Sit.", "Somebody poisoned {name} yesterday. Who got that close?" ],
      [ "Take your seats.", "{name} should be dead. Who handed it over?" ],
      [ "Sit down.", "The shield saved {name}. The poisoner is still here." ]
    ],
    "tableOpenShieldYou": [
      [ "Sit.", "Somebody poisoned you yesterday. Who got that close?" ],
      [ "Take your seats.", "You should be dead. Who handed it over?" ]
    ],
    "inviteQuiet": [
      [ "{name}. You have been very quiet." ],
      [ "{name}. Who are you looking at?" ],
      [ "{name}. Silence is a choice too." ]
    ],
    "tableClose": [
      [ "Enough talking.", "Pick up your slates." ],
      [ "I have heard enough.", "Slates." ],
      [ "Time.", "The talking is over." ],
      [ "It is time to vote.", "Pick up your slates." ]
    ],
    "slateIntro": [
      [ "Write a name.", "Turn it when I come to you." ],
      [ "One name each.", "Show it when I ask." ],
      [ "Write down the name you want banished.", "Do not show anyone. Not yet." ]
    ],
    "tableTie": [
      [ "A tie.", "Only {names} can go now. Again." ],
      [ "Split down the middle.", "{names}." ],
      [ "We have a tie.", "{names}." ]
    ],
    "tieStandoff": [
      [ "Look at them.", "One of them leaves on this vote." ],
      [ "Only they can go now.", "Write again." ],
      [ "Choose again.", "And this time, choose." ]
    ],
    "tableLot": [
      [ "Tied. Again.", "You have had two chances.", "Now the castle chooses." ],
      [ "Still tied.", "You could not decide.", "So the castle will decide for you." ],
      [ "Twice. Twice you could not choose.", "Then it is out of your hands." ]
    ],
    "tieDrawRoll": [
      [ "{names}.", "One of you leaves this table now." ],
      [ "{names}.", "Only one of you walks back out." ],
      [ "{names}.", "Look at each other. One of you is going." ]
    ],
    "tieDrawPick": [
      [ "The castle has chosen." ],
      [ "And the castle chooses…" ]
    ],
    "banishLot": [
      [ "{name}.", "The castle has chosen you." ],
      [ "{name}.", "Fate has done what the table could not." ]
    ],
    "banishLotYou": [
      [ "The castle has chosen.", "It is you." ]
    ],
    "banishName": [
      [ "{name}.", "You have been banished." ],
      [ "{name}.", "The table has spoken." ],
      [ "The table has chosen.", "{name}." ],
      [ "{name}.", "I am so sorry. You have been banished." ],
      [ "{name}.", "Get your coat. You have been banished." ],
      [ "The chalk is dry.", "{name}, you have been banished." ],
      [ "{name}.", "They have made up their minds. Off you go." ]
    ],
    "banishNameYou": [
      [ "The table has spoken.", "You have been banished." ]
    ],
    "lastWords": [
      [ "{name}. Your last words. Keep your role to yourself." ],
      [ "{name}, what would you leave them with? No roles yet." ]
    ],
    "lastWordsYou": [
      [ "Your last words. Keep your role to yourself." ]
    ],
    "banishedTraitor": [
      [ "{name}...", "was a Traitor." ],
      [ "{name} was a Traitor.", "Do not get comfortable." ],
      [ "A Traitor.", "Finally." ],
      [ "Oh my goodness.", "{name} was a Traitor." ],
      [ "A Traitor.", "Well done, Faithfuls. Well done." ],
      [ "You were right about {name}.", "A Traitor. Breathe." ],
      [ "{name} lied to every one of you.", "A Traitor." ],
      [ "Look at that.", "{name}. A Traitor, at your own table." ]
    ],
    "banishedFaithful": [
      [ "{name}...", "was Faithful." ],
      [ "{name} was Faithful.", "The Traitors thank you." ],
      [ "Faithful.", "You sent home an innocent." ],
      [ "Oh no.", "{name} was a Faithful." ],
      [ "A Faithful.", "Traitors, you must be delighted." ],
      [ "{name} told you the truth.", "Faithful. Every word of it." ],
      [ "I wish I had better news.", "{name} was Faithful." ],
      [ "Faithful.", "Hold on to that feeling. You earned it." ]
    ],
    "banishedTraitorYou": [
      [ "You were a Traitor.", "Now everybody knows." ]
    ],
    "banishedFaithfulYou": [
      [ "You were Faithful.", "They sent you home anyway." ]
    ],
    "tableToWork": [
      [ "That is the table.", "Back to work. The poison is out again." ],
      [ "Go.", "The castle needs you. So do they." ]
    ],
    "tableToFire": [
      [ "{count} of you left.", "No more work. Tonight, the fire." ]
    ],
    "traitorsGone": [
      [ "That was the last Traitor.", "It is over." ],
      [ "The Traitors are gone.", "Faithfuls, you have done it." ]
    ],
    "sendOff": [
      [ "Go." ],
      [ "Off you go." ]
    ],
    "tasksFirst": [
      [ "{Time}. Every job pays. Most jobs wins a shield.", "Somebody here carries poison." ],
      [ "The castle is yours for {time}.", "Most jobs wins the shield. Watch who gets close." ],
      [ "{Time} to fill the pot. Go exploring.", "Most jobs wins a shield. Somebody has poison." ],
      [ "Every job fills the pot. Most jobs wins the shield.", "{Time}. Mind the poison." ]
    ],
    "tasksOpen": [
      [ "Another day. {count} of you.", "The jobs are waiting. So is the poison." ],
      [ "{Time}. Most jobs wins the shield.", "Work, and watch." ],
      [ "Back to work.", "Somebody is carrying it again." ],
      [ "{count} left.", "One of them has poison." ],
      [ "Good morning, all.", "Off you go. Fill that pot." ],
      [ "{count} of you came back to work.", "The poison did too." ],
      [ "Sleeves up. {count} of you.", "Do the jobs. Mind your backs." ],
      [ "The castle is filthy and the pot is hungry.", "Off you go." ],
      [ "{Time}.", "Keep your hands busy and your eyes open." ]
    ],
    "tasksWingOpen": [
      [ "And today, {name} is open.", "Half your jobs are in it." ],
      [ "Today I unlock {name}.", "Half of you will work there." ]
    ],
    "tasksWing": [
      [ "Half of today is in {name}." ],
      [ "Today, mind {name}.", "Half your jobs are there." ],
      [ "Today belongs to {name}." ]
    ],
    "twistOpenSealed": [
      [ "One more thing today.", "Tonight, the slates stay sealed." ],
      [ "A change today.", "Nobody will see your vote. Only the count." ]
    ],
    "twistOpenVeiled": [
      [ "Today has a twist.", "Whoever goes tonight goes without a word." ],
      [ "One change today.", "The banished will not say what they were." ]
    ],
    "twistOpenHeavy": [
      [ "Today, the shield is worth more.", "Its holder's vote counts twice." ],
      [ "Work hard today.", "The shield brings a double vote." ]
    ],
    "twistOpenClue": [
      [ "I have whispered to one Faithful.", "They know a name that is safe." ],
      [ "One of you knows something today.", "A safe name. From me." ]
    ],
    "twistOpenNoShield": [
      [ "No shield today.", "Nobody is safe tonight." ],
      [ "Today the shield stays with me.", "Anyone can die tonight." ]
    ],
    "twistOpenBlackout": [
      [ "Mind the bell today.", "When it rings, the lights go." ],
      [ "The fuses are old.", "At the bell, you will be in the dark." ]
    ],
    "clueYou": [
      [ "A word in your ear.", "{name} is not a Traitor." ],
      [ "Only you hear this.", "{name} is Faithful." ]
    ],
    "twistTableSealed": [
      [ "The slates stay sealed tonight.", "I will only tell you the count." ]
    ],
    "twistTableVeiled": [
      [ "Remember. Whoever goes tonight goes in silence." ]
    ],
    "twistTableHeavy": [
      [ "{name} held the shield.", "Their slate counts twice." ]
    ],
    "twistTableHeavyNone": [
      [ "Nobody held the shield.", "Every slate counts once." ]
    ],
    /* For a game with the switch nobody is shown (claudia-gag.js). */
    "gagFireRead": [
      [ "It says… Claudia.", "That is me. I am Claudia." ],
      [ "This one says… Claudia.", "I am checking. Yes. That is me." ]
    ],
    "gagFireThrew": [
      [ "{name}.", "I gave you a castle." ],
      [ "{name}.", "I learned your name. You will regret that." ]
    ],
    "gagFireThrewYou": [
      [ "You.", "I gave you a castle." ],
      [ "You.", "I learned your name. You will regret that." ]
    ],
    "gagFireRules": [
      [ "Rules are rules.", "I wrote them.", "I was showing off." ],
      [ "Whoever is named must go.", "I wrote that rule.", "I am an idiot." ]
    ],
    "gagFireLast": [
      [ "Nobody touch my hair.", "Even if that is all there is." ],
      [ "Hold my calls.", "Nobody touch my hair." ]
    ],
    "gagFireBack": [
      [ "Did I miss anything?" ],
      [ "Well. That was bracing." ]
    ],
    "gagFireHell": [
      [ "I have been to hell.", "It is badly lit.", "I left them notes." ],
      [ "I met the devil.", "He asked for a photograph.", "I said no." ]
    ],
    "gagFireKnow": [
      [ "I know, Pibble.", "Thank you, Pibble. Out." ],
      [ "It is a look, Pibble.", "Out." ]
    ],
    "gagFireAgain": [
      [ "That vote did not count.", "Vote again. Leave me out of it." ],
      [ "We will never speak of this.", "Vote again. Properly." ]
    ],
    "gagSlateOne": [
      [ "Claudia.", "Somebody has misspelled a name." ],
      [ "Claudia.", "That is not one of the players." ]
    ],
    "gagSlateTwo": [
      [ "Claudia. Again.", "What a funny coincidence." ],
      [ "Claudia.", "I am beginning to notice a theme." ]
    ],
    "gagSlateThree": [
      [ "Claudia.", "I gave you breakfast." ],
      [ "Claudia.", "I did your hair lights myself." ]
    ],
    "gagSlateFour": [
      [ "Claudia.", "Right. I see. Give me those." ],
      [ "Claudia.", "I own the chair you are sitting on." ]
    ],
    "gagSlateLast": [
      [ "{name}. Not you as well.", "Claudia." ],
      [ "{name}. I liked you.", "Claudia." ]
    ],
    "gagTableVerdict": [
      [ "I have been banished.", "From my own table. In my own castle." ]
    ],
    "gagTableWords": [
      [ "I have heard so many last words.", "They sound much worse from here." ],
      [ "I would like to thank myself.", "I was wonderful." ]
    ],
    "gagTableLeave": [
      [ "I am…", "extremely upset." ]
    ],
    "gagTableBack": [
      [ "I am… the host.", "Sit down." ]
    ],
    "gagTableOut": [
      [ "Out, Pibble.", "Put the biscuits down." ],
      [ "Give me the cards, Pibble.", "Out." ]
    ],
    "gagTableAgain": [
      [ "We will do that again.", "This time, write somebody else." ]
    ],
    "gagBinOne": [
      [ "One slate says Claudia.", "Very brave. It is in the bin." ],
      [ "Somebody has written Claudia.", "I know your handwriting. Bin." ]
    ],
    "gagBinMany": [
      [ "{count} slates say Claudia.", "They are in the bin." ],
      [ "{count} of you wrote Claudia.", "I am not angry. I am writing it down." ]
    ],
    "gagTeaIn": [
      [ "Did you really think I would drink that?" ]
    ],
    "gagTeaPlant": [
      [ "I gave it to the plant.", "The plant has resigned." ],
      [ "I poured it in the plant.", "The plant was a Faithful." ]
    ],
    "gagTeaWaste": [
      [ "Somebody wasted a whole bottle on me.", "Nobody is dead. Except the plant." ]
    ],
    "gagTeaOut": [
      [ "Thank you, Pibble.", "You may stop trembling." ]
    ],
    "boatsOpen": [
      [ "No table yet.", "Tonight, {count} of you cross the loch." ],
      [ "Look at the water.", "All {count} of you want to be across it." ],
      [ "The house is that way.", "{count} of you. And these are the boats." ]
    ],
    "boatsSeats": [
      [ "Count the seats.", "There are only {count}." ],
      [ "{count} seats.", "You can all do that sum." ],
      [ "I had {count} seats made ready.", "I did not miscount." ]
    ],
    "boatsRules": [
      [ "Two to a boat. Both must agree.", "And either of you can change your mind." ],
      [ "Find somebody. Both say yes, and you have a boat.", "Until they climb out of it." ],
      [ "Nobody rows alone.", "Ask nicely. Then watch who you asked." ]
    ],
    "boatsMoney": [
      [ "Or stay behind, and leave with {pot}.", "It comes out of the pot." ],
      [ "Anybody can take {pot} and go home.", "The others are paying for it." ]
    ],
    "boatsGo": [
      [ "When the bell goes, you have twenty seconds.", "Find a friend." ],
      [ "Whoever is on the shore at the end is out.", "Go." ],
      [ "Left on the shore, you go home.", "Off you go." ]
    ],
    "boatsCall": [
      [ "Last call.", "If you are standing up, you are losing." ],
      [ "Twenty seconds.", "Beg, if it helps." ],
      [ "Last call.", "Anybody want to change their mind?" ]
    ],
    "boatsCallCoracle": [
      [ "Last call.", "The coracle is loose. It takes one." ],
      [ "Twenty seconds.", "One small boat, for whoever is quickest." ]
    ],
    "boatsGone": [
      [ "There they go.", "And on the shore: {name}." ],
      [ "Nobody turned round.", "Left behind: {name}." ]
    ],
    "boatsGoneTwo": [
      [ "There they go.", "And on the shore: {names}." ],
      [ "Nobody turned round.", "Left behind: {names}." ]
    ],
    "boatsLeft": [
      [ "{name}. Nobody kept you a seat.", "Tell them what you think of that." ],
      [ "They can still hear you, {name}.", "Not for long." ],
      [ "{name}. Every one of them saw you standing there.", "Say something." ]
    ],
    "boatsLeftYou": [
      [ "Nobody kept you a seat.", "Tell them what you think of that." ],
      [ "They can still hear you.", "Not for long." ]
    ],
    "boatsTook": [
      [ "{name} had a choice.", "{name} chose {pot}." ],
      [ "{pot}, {name}.", "I hope they forgive you." ]
    ],
    "boatsTookYou": [
      [ "You had a choice.", "You chose {pot}." ],
      [ "{pot}. It is yours.", "I hope they forgive you." ]
    ],
    "boatsWasTraitor": [
      [ "A Traitor, and you left them standing there.", "Well done." ],
      [ "{name} was a Traitor.", "You rowed away from the right one." ]
    ],
    "boatsWasTraitorYou": [
      [ "They rowed away from a Traitor.", "They did not even know." ]
    ],
    "boatsWasFaithful": [
      [ "{name} was Faithful.", "One of you should have moved over." ],
      [ "Faithful.", "And somebody out there is smiling." ]
    ],
    "boatsWasFaithfulYou": [
      [ "Faithful, and left behind.", "Somebody out there is smiling." ]
    ],
    "boatsAlone": [
      [ "Nobody else can hear a word. Ask {name} anything." ],
      [ "No walls, no doors, nobody listening. Just {name}." ]
    ],
    "boatsCoracle": [
      [ "Nobody to talk to. Watch who is whispering." ]
    ],
    "boatsLanded": [
      [ "Mind the step.", "And mind what you were just told." ],
      [ "Across, and mostly in one piece.", "Now you can sit down and accuse each other." ],
      [ "The table is laid.", "There is an empty chair at it. You put it there." ]
    ],
    "tableAfterBoats": [
      [ "Somebody was left on that shore tonight.", "Somebody here let it happen." ],
      [ "You have all been in a boat with somebody.", "What did they tell you?" ]
    ],
    "tableAskBoat": [
      [ "{name}. You got out of a boat tonight.", "Why?" ],
      [ "{name}, you left somebody sitting there.", "What did you know about them?" ]
    ],
    "tableAskBoatYou": [
      [ "You got out of a boat tonight.", "Why?" ]
    ],
    "sealedResult": [
      [ "The slates stay sealed.", "{name}. {count} votes." ],
      [ "{count} votes for {name}.", "Nobody will know whose." ]
    ],
    "banishVeiled": [
      [ "Not tonight, {name}.", "Leave without a word." ],
      [ "Say nothing, {name}.", "Just go." ]
    ],
    "banishedVeiled": [
      [ "We will learn what {name} was at the end." ],
      [ "Traitor or Faithful? Nobody knows." ]
    ],
    "rollcallOpen": [
      [ "No walking in today.", "I will call you down." ],
      [ "Answer when I call you.", "If you can." ]
    ],
    "rollcallName": [
      [ "{names}." ],
      [ "{names}. Come down." ],
      [ "Next. {names}." ]
    ],
    "tableAskWrong": [
      [ "You sent a Faithful home. Who led the vote against {name}?" ],
      [ "Who got it wrong about {name}? Why trust you today?" ]
    ],
    "tableAskEvidence": [
      [ "Who saw a hand-over they cannot explain?" ],
      [ "Whose story would you like to hear twice?" ]
    ],
    "tableAskShield": [
      [ "{name}. You held the shield.", "Who came close to you yesterday?" ],
      [ "{name}, the shield was yours.", "Who were you watching?" ]
    ],
    "tableAskLast": [
      [ "{name}. Last down this morning.", "Why so slow?" ],
      [ "{name}, you came down last.", "Where were you?" ]
    ],
    "tasksOpenLate": [
      [ "{Time}. Go." ],
      [ "{count} of you. {Time}." ],
      [ "Back to work.", "Somebody is still carrying it." ],
      [ "{Time}. Fewer of you. Same poison." ],
      [ "{Time}. You know what to do." ],
      [ "{count} left. {Time}. Be quick." ],
      [ "Same castle. Fewer people.", "{Time}." ],
      [ "You know how this goes.", "{Time}. Trust nobody." ]
    ],
    "poisonYou": [
      [ "It is in your pocket.", "Stand by a Faithful. Hold still. Before the bell." ],
      [ "The poison is yours today.", "Pick your moment. Before the bell." ]
    ],
    "poisonPartner": [
      [ "{name} has the poison today.", "Keep them covered." ],
      [ "Today it is {name}.", "Make sure nobody is watching." ]
    ],
    /* The open table. She says out loud that there are no turns,
       because a room that has spent the whole night being told to wait
       its turn will otherwise wait for one. */
    "fireOpen": [
      [ "{pot}, and a fire.", "Now we find out whose it is." ],
      [ "Here we are. {pot}.", "Everything from here is out loud." ],
      [ "Here we are. The Fire of Truth.", "{pot} on the line." ]
    ],
    "fireRules": [
      [ "There may still be a Traitor here.", "End the game, all of you agreeing. Or banish again." ],
      [ "First, do you end it?", "It must be unanimous. If not, somebody goes." ]
    ],
    "fireOfTruth": [
      [ "End the game. Or banish again.", "Into the pouch." ],
      [ "Are you done?", "Or is a Traitor still here?" ],
      [ "Do you want to end the game?", "Or banish again?" ]
    ],
    "decideEnd": [
      [ "Unanimous.", "The game is over." ],
      [ "You have all agreed.", "The game is over." ]
    ],
    "decideBanish": [
      [ "Not unanimous.", "Then we banish again." ],
      [ "Somebody is not sure.", "Again." ]
    ],
    "fireWarn": [
      [ "One name.", "Get it wrong, they take everything." ],
      [ "Choose badly and they take the pot." ]
    ],
    "voteName": [
      [ "One name each. Somebody is going." ],
      [ "Name somebody.", "A Traitor is sitting here." ]
    ],
    "voteNameTie": [
      [ "Tied.", "{names}." ],
      [ "The fire cannot take two.", "{names}." ]
    ],
    "fireTieStakes": [
      [ "Everything you have played for.", "And it comes down to this." ],
      [ "The money is right there.", "And one of you will never touch it." ],
      [ "No more hiding.", "Not now. Not at this fire." ]
    ],
    "fireTieFaces": [
      [ "Look at each other.", "Really look." ],
      [ "One of these faces is lying to you.", "Maybe." ],
      [ "Friends, at this table.", "Not at this fire." ]
    ],
    "fireTieAgain": [
      [ "Write again.", "Split again, and the fire chooses for you." ],
      [ "One more slate.", "Make it count. There is no other." ],
      [ "Choose.", "Because if you cannot, the castle will." ]
    ],
    "pouchIntro": [
      [ "{name}. Your pouch." ],
      [ "{name}. Give it to me." ]
    ],
    "pouchThrow": [
      [ "Let's see." ],
      [ "Now." ]
    ],
    "revealFaithful": [
      [ "{name}...", "was Faithful." ],
      [ "Green.", "{name} was Faithful." ]
    ],
    "revealVeiled": [
      [ "The fire keeps {name}'s secret.", "For now." ],
      [ "Nothing.", "{name} goes, and we do not know." ]
    ],
    "revealVeiledYou": [
      [ "The fire keeps your secret.", "For now." ]
    ],
    "hiddenRolesTable": [
      [ "Remember. Nobody banished tells you what they were.", "Not until the end." ]
    ],
    "revealTraitor": [
      [ "{name}...", "was a Traitor." ],
      [ "Red.", "{name}. Traitor." ]
    ],
    "endPouches": [
      [ "But you will not leave not knowing.", "The pouches, one at a time." ]
    ],
    "endPouchesCaught": [
      [ "The game is over.", "The pouches, one at a time." ]
    ],
    "finalTwoReveal": [
      [ "Two remain. The game ends here.", "Reveal yourselves. One at a time." ]
    ],
    "finalPouchIntro": [
      [ "{name}.", "Your pouch." ],
      [ "Next. {name}.", "Hand it over." ]
    ],
    "finalPouchLast": [
      [ "One pouch left.", "{name}." ],
      [ "And the last.", "{name}." ]
    ],
    "finalFaithful": [
      [ "{name}...", "Faithful." ]
    ],
    "finalTraitor": [
      [ "{name}...", "TRAITOR." ]
    ],
    "pouchIntroYou": [
      [ "Your pouch now." ]
    ],
    "finalPouchYou": [
      [ "Hand me your pouch." ]
    ],
    "finalPouchYouLast": [
      [ "One left. Yours." ]
    ],
    "finalTraitorYou": [
      [ "Red.", "Traitor all night." ],
      [ "Red.", "You lied. And they let you." ]
    ],
    "finalFaithfulYou": [
      [ "Green.", "Exactly what you said you were." ],
      [ "Green, of course.", "The truth nearly cost you." ]
    ],
    "revealTraitorYou": [
      [ "Red.", "You were the Traitor." ]
    ],
    "revealFaithfulYou": [
      [ "Green.", "You were Faithful." ]
    ],
    "againAfterFaithful": [
      [ "Same question. End it, or go again." ]
    ],
    "wonFaithful": [
      [ "No Traitor left.", "{pot}. Yours." ]
    ],
    "wonFaithfulClean": [
      [ "There was never a Traitor here.", "{pot} is yours." ]
    ],
    "wonTraitor": [
      [ "You were all so kind to a Traitor.", "{pot}. Yours alone." ]
    ],
    "lostFaithful": [
      [ "A Traitor sat beside you to the end.", "They take the pot." ]
    ],
    "lostOut": [
      [ "You did not make the end.", "The Faithful share {pot}." ]
    ],
    "lostBurned": [
      [ "You were named.", "The pot goes on without you." ]
    ],
    "lostTraitorCaught": [
      [ "They found you.", "The Faithful take the pot." ]
    ],
    "wiseIntro": [
      [ "One more thing.", "The Traitors will choose a Wise One." ],
      [ "Not yet.", "First, the Traitors choose a Wise One." ]
    ],
    "wiseRules": [
      [ "Once, at a round table, the Wise One overrules you.", "Whoever they name goes." ],
      [ "One vote that outweighs every other.", "Once. At the table." ]
    ],
    "wiseChoose": [
      [ "Traitors.", "You have ten seconds." ],
      [ "Ten seconds, Traitors.", "Choose." ]
    ],
    "wiseChosen": [
      [ "It is done.", "The Wise One is among you." ],
      [ "The Traitors have chosen.", "Only they know who." ]
    ],
    "wiseYou": [
      [ "You are the Wise One.", "Once, at the table, your vote is the vote." ],
      [ "A Traitor chose you.", "Make them regret it." ]
    ],
    "wiseTraitor": [
      [ "{name} is your Wise One.", "Nobody else knows." ],
      [ "{name}.", "Now you know whose vote to fear." ]
    ],
    "overruleWarn": [
      [ "Before I turn them.", "One of these slates overrules the rest." ],
      [ "Wait.", "The Wise One has voted today." ]
    ],
    "overruleTurn": [
      [ "The last slate.", "The Wise One." ],
      [ "And finally.", "The slate that decides." ]
    ],
    "overruleName": [
      [ "{name} is the Wise One.", "And they overrule you all." ],
      [ "The Wise One is {name}.", "The table is overruled." ]
    ],
    "overruleNameYou": [
      [ "You are the Wise One.", "And you have overruled the table." ]
    ],
    "overruleVoid": [
      [ "Your slates.", "Every one of them.", "Worthless." ],
      [ "The table has spoken.", "And it does not matter." ],
      [ "Everything you wrote tonight.", "Gone." ]
    ],
    "overruleSends": [
      [ "{name}.", "The Wise One sends you home." ],
      [ "{name}.", "One slate. And you are gone." ]
    ],
    "overruleSendsYou": [
      [ "You.", "The Wise One sends you home." ]
    ],

    /* ---------------- out in the grounds ----------------
       Claudia walking, between one room and the next, talking to the
       camera. `vista()` below chooses among these; nothing else should,
       because each set assumes something about the day that `vista()` has
       checked. All of them are public. They run longer than the rest of
       the book (12 to 34 words, a dozen at most in a sentence), because
       here the talking is the scene.

       Two rules for anybody adding to them. The breakfast sets are
       spoken before the room knows who died, or whether anyone did, so
       they may only tease in ways that are true every morning. And no
       line may say how many Traitors are left, or that one is. */
    "vistaTasksFirst": [
      [ "Look at it.", "Turrets, a loch, eleven chimneys.", "You'd never guess what it does to friendships." ],
      [ "They've unpacked.", "Somebody brought a hairdryer.", "Nobody thought to bring a lawyer." ],
      [ "Isn't this nice?", "Fresh air, new friends, a fire in the hall.", "Give it until lunch." ],
      [ "It's the first morning and everybody is being lovely.", "I adore this bit.", "It's like watching lambs queue." ],
      [ "I've given them a castle, some chores and a reason to lie.", "My parents did much the same." ],
      [ "Right now they all like each other.", "I've had the grounds photographed, so we can remember it." ],
      [ "Every one of them told me they're an excellent judge of character.", "Every one.", "I wrote it down." ],
      [ "Mind that step, it's been loose since the last lot.", "We never found out which of them loosened it." ],
      [ "New people.", "I do love new people.", "They still laugh at each other's jokes." ],
      [ "I've had the beds made, the silver polished and the exits checked.", "There's one exit.", "I'm standing in front of it." ],
      [ "You can hear them from here, telling each other their real names.", "It's sweet.", "It's also evidence." ],
      [ "A castle, a loch, a big pot of money.", "What a lovely place to find out what your friends are like." ],
      [ "They asked me for the wifi password.", "I said it's trust.", "It isn't, but they've been typing it in all morning." ],
      [ "Come on, up the hill.", "I want to see them while they still look rested." ]
    ],
    "vistaTasks": [
      [ "A full day's work ahead of them.", "Candles, crockery, lifting.", "And all the time, somebody standing slightly too close." ],
      [ "Keep up.", "I walk this path twice daily and nobody's pushed me in yet.", "It's the ducks I don't trust." ],
      [ "I do love a chore.", "It keeps the hands busy.", "And it's the hands you want to be watching." ],
      [ "People say a castle this size must be lonely.", "Not at all.", "There's always someone right behind you." ],
      [ "In there, they're dusting, fetching, counting spoons.", "Count them twice, I say.", "Something always goes missing." ],
      [ "The Faithful think today is about filling the pot.", "Bless them.", "The pot is just how I keep them indoors." ],
      [ "If anybody offers to carry something for you today, say no.", "If they offer twice, run." ],
      [ "I've walked right round the house.", "Forty-one windows, and at every one, somebody pretending not to look." ],
      [ "Good boots, a warm coat, a healthy suspicion of everyone.", "That's all you need in the Highlands." ],
      [ "You learn a lot about people from how they wash up.", "The guilty ones do the pans." ],
      [ "There's a heron down there that hasn't moved in days.", "It's watching one fish.", "I'd make it a Traitor in a heartbeat." ],
      [ "I could tell them everything, of course.", "One word from me and they'd all be home by teatime.", "Where's the fun in that?" ],
      [ "Somebody asked me this morning if the castle is haunted.", "I said, not yet." ],
      [ "The gardener says the moles are back.", "Working in the dark, ruining everything, never seen.", "I said, we've had guests like that." ],
      [ "Honest work, honest sweat, honest faces.", "Two out of three isn't bad." ],
      [ "Everybody's very busy in there.", "It's funny how the busy ones never remember where they were." ],
      [ "They've each got a little list.", "Polish this, mend that.", "Nobody has added staying alive, which seems an oversight." ],
      [ "That smell is woodsmoke, wet dog and ambition.", "We don't have a dog." ],
      [ "There's money in the pot and poison in the pantry.", "I do like a well-stocked house." ],
      [ "My grandmother had a rule about house guests.", "Three days, then count the silver.", "She'd have had this lot searched at the gate." ]
    ],
    "vistaAfterFaithful": [
      [ "Let's talk about {name}.", "Faithful.", "They studied an honest face for an hour and got it wrong." ],
      [ "{name} told them.", "{name} said it plainly, more than once.", "It turns out the truth is no defence at all." ],
      [ "So that's {name} gone, and nothing whatever solved.", "They held a vote on it.", "I was so proud." ],
      [ "I went up to strip {name}'s bed.", "Hospital corners.", "That should have told them everything." ],
      [ "There's an apology going round the castle today.", "It's very moving.", "{name} is forty miles away and can't hear it." ],
      [ "They were certain about {name}.", "Completely certain.", "I've got socks with better judgement." ],
      [ "{name} was Faithful, and they threw {name} out like old soup.", "Good soup, as it turns out." ],
      [ "At the last table they caught a perfectly good Faithful.", "If {name} had been any more honest, they'd have called the police." ],
      [ "A moment for {name}, please.", "That's enough.", "They got it wrong, and there's work to do." ],
      [ "It takes real teamwork to be that wrong about {name}.", "I've seen sheep make better decisions, and one was in the loch." ]
    ],
    "vistaAfterTraitor": [
      [ "They did it.", "They actually did it.", "{name}, a Traitor, out of the front door in broad daylight." ],
      [ "{name} nearly had me fooled, and I knew.", "You have to admire that.", "You don't have to miss it." ],
      [ "Did you see their faces when {name} went?", "Suddenly everybody's a detective.", "One of them has asked for a magnifying glass." ],
      [ "That's {name} gone, and one Traitor fewer under my roof.", "The Faithful are walking differently today.", "Taller.", "It makes them such an easy shape to spot." ],
      [ "Goodbye, {name}.", "Lovely manners, terrible secret.", "The towels were folded beautifully, I'll give them that." ],
      [ "I checked, and {name} took the good soap.", "A Traitor to the very end." ],
      [ "They've caught {name}, and now they think they're good at this.", "Nothing is more dangerous than a Faithful with confidence." ],
      [ "{name} was a Traitor, and now the whole castle feels clever.", "I've sent them a cake.", "I haven't told them who baked it." ]
    ],
    "vistaAfterVeiled": [
      [ "{name} is gone, and nobody knows what they sent away.", "I do.", "I'm told it's very annoying." ],
      [ "Was {name} a Traitor?", "Was {name} as Faithful as a spaniel?", "I've decided to keep that for myself." ],
      [ "They keep asking me about {name}.", "I've started humming.", "It's amazing how quickly people give up." ],
      [ "{name} left without telling them.", "So now the whole house is arguing with an empty chair.", "The chair is winning." ],
      [ "It's a strange feeling, not knowing if you've won or lost.", "They have {name} to thank for it.", "Or to apologise to." ],
      [ "I know what {name} was.", "It's on a card, in my pocket, under a tissue.", "They'd have to catch me first." ],
      [ "Half of them feel guilty about {name}.", "Half of them feel marvellous.", "Somebody's got that the wrong way round." ],
      [ "The truth about {name} went down the drive with {name}.", "It'll be back.", "It never picks a good moment." ]
    ],
    "vistaAfterExposed": [
      [ "{name} had a whole day, a whole castle and a whole bottle.", "And did nothing.", "I've had houseplants with more drive." ],
      [ "A Traitor who won't poison anybody.", "That's just a guest.", "So {name} had to go." ],
      [ "I don't enjoy doing that, you know.", "Naming {name} in front of everyone.", "I slept beautifully, but I didn't enjoy it." ],
      [ "Poor {name}.", "All that wickedness, and it never left the pocket.", "I'd call it stage fright." ],
      [ "There's one rule for Traitors in my house.", "Just the one.", "{name} managed to break it by standing still." ],
      [ "{name} went without a vote, without a speech and without supper.", "The poison's fine.", "I had it put back in the fridge." ]
    ],
    "vistaAfterNobody": [
      [ "They had a whole table, all those chairs and plenty to say.", "And not one person sent home.", "I felt quite overdressed." ],
      [ "Nobody banished.", "I'd laid out a coat for somebody and everything.", "It's still on the peg." ],
      [ "An entire round table and not one goodbye.", "I'd practised my sad face.", "It's wasted on the loch." ],
      [ "They couldn't bring themselves to banish anybody.", "How kind.", "Kindness is how you end up sleeping next door to a Traitor." ],
      [ "Nobody was sent home, so they all think they're trusted.", "That's adorable.", "That's going to ruin somebody's week." ],
      [ "An empty car went down the drive last time.", "The driver was very disappointed.", "There were tissues on the back seat." ]
    ],
    "vistaLastDay": [
      [ "This is the last day of work.", "After this there's a table, and after the table, a fire.", "I've been hiding the matches from myself." ],
      [ "Last chores.", "Do them nicely.", "By tomorrow nobody will care who polished the candlesticks." ],
      [ "I can count the days they have left on one finger.", "I won't tell you which finger." ],
      [ "The castle gets quieter just before the end.", "You hear every stair.", "You hear everybody thinking." ],
      [ "One more day and it's the fire.", "Some people are sad about that.", "Some people have been practising looking sad." ],
      [ "So few of them now, and so much money.", "It does something to a person's smile.", "Watch the corners." ],
      [ "Tomorrow there'll be a fire, and somebody will cry.", "I've packed for it.", "Tissues, gloves, a small sandwich." ]
    ],
    "vistaTwist": [
      [ "I woke up early and changed a rule.", "I could have had a swim.", "This felt colder." ],
      [ "They think they know how this works.", "That's why I've moved something.", "I'll tell them when they're comfortable." ],
      [ "There's a little surprise today.", "I've been carrying it round all morning like a stolen biscuit." ],
      [ "Everybody had a plan last night.", "Such good plans.", "I've just put a brick through the window of all of them." ],
      [ "You can't let a game get comfortable.", "It sits down, takes its shoes off, starts trusting people.", "So today, something's different." ],
      [ "A small change to the day.", "I say small.", "The last person who called it small cried into a scone." ]
    ],
    "vistaNightFirst": [
      [ "First night in a new house.", "You never sleep.", "There's the creak, then the other creak, then the one that's breathing." ],
      [ "They've all gone up to bed with a hot drink.", "Nobody asked who made it." ],
      [ "This is when it stops being a holiday.", "You can tell by the locks.", "Listen to them all turning." ],
      [ "I told them the castle was perfectly safe at night.", "I had my gloves on.", "It doesn't count if you're wearing gloves." ],
      [ "They've each picked a best friend.", "On the first day.", "I give it one more breakfast." ],
      [ "Every candle in there was lit by somebody with a theory.", "First-night theories are always terrible.", "I've heard three and loved them all." ],
      [ "Nobody warns you how dark it gets out here.", "I should have mentioned it.", "I did think about mentioning it." ],
      [ "The first goodnight is my favourite.", "So polite.", "Everyone says see you in the morning, as though that's settled." ],
      [ "I put a little chocolate on every pillow.", "I like to be remembered fondly, whatever happens." ],
      [ "I showed them to their rooms.", "Every one of them tried the lock.", "Twice, some of them.", "Quick learners." ],
      [ "All day they've been saying what a beautiful castle it is.", "Nobody's saying it now." ],
      [ "The first night's always noisy.", "Doors, whispers, somebody tall trying to creep.", "It takes them a while to learn the stairs." ]
    ],
    "vistaNight": [
      [ "That's an owl.", "At least, I've decided it's an owl.", "At this hour you want to be firm about these things." ],
      [ "Watch the windows.", "One by one, they go dark.", "There's always one that takes its time." ],
      [ "I love the castle at night.", "All that stone, holding its breath." ],
      [ "Somebody up there is lying awake feeling guilty.", "Somebody up there is fast asleep, and ought to be." ],
      [ "Lock your door, they always say.", "With what?", "I've got all the keys." ],
      [ "A cloak is a wonderful thing.", "Warm, practical, hides a multitude of sins.", "Mine's got pockets for the rest of them." ],
      [ "The loch goes black about now.", "Properly black, like it's been told something." ],
      [ "Do you know what a good lie needs?", "A little bit of truth, and eight hours' sleep." ],
      [ "I always walk at this hour.", "It clears the head.", "It also lets me see whose curtains are moving." ],
      [ "Candles are terribly flattering.", "Everybody looks innocent by candlelight.", "I've bought four hundred of them." ],
      [ "There's a floorboard outside the third bedroom that squeaks.", "I could have it fixed.", "I'm not going to have it fixed." ],
      [ "Nothing out here but bats, moths and me.", "The bats go round the long way now." ],
      [ "If you hear footsteps tonight, count them.", "If they stop, that's probably fine." ],
      [ "Everybody says the same thing before bed.", "I'm so tired, I trust you all, goodnight.", "Only one of those is ever true." ],
      [ "They say never go to bed on an argument.", "In this house you'd be up for a week." ],
      [ "Nice thick walls, these.", "They were built to keep the cold out.", "They're also excellent at keeping things in." ],
      [ "It's the turret I'd keep an eye on.", "Everyone watches the front door.", "Hardly anyone looks up." ],
      [ "I've got a lantern, but I don't like to hold it up.", "You see such disappointing things." ],
      [ "Trust is a bit like this path.", "Lovely in daylight.", "After dark you start to wonder who put the stones there." ],
      [ "Cold, isn't it?", "I've got wool on top of wool on top of doubt." ]
    ],
    "vistaNightShield": [
      [ "{name} has the shield tonight.", "Imagine that.", "An entire night's sleep, in this house." ],
      [ "All that scrubbing, and {name} gets one safe night for it.", "I've seen worse wages." ],
      [ "Sweet dreams, {name}.", "You earned them.", "Everybody else can have the other sort." ],
      [ "There's one bedroom I won't be worrying about tonight.", "{name} can snore.", "The rest of them should probably listen out." ],
      [ "{name} worked like a donkey and now can't be touched until morning.", "There's a lesson there for the lazy.", "It's a short lesson." ],
      [ "The poison can't touch {name} tonight.", "That leaves plenty of other doors.", "I've counted them." ],
      [ "If I were {name}, I'd be unbearable about that shield.", "I'd wear it down to dinner.", "I'd wear it in the bath." ],
      [ "A shield is a funny sort of present.", "{name} gets to wake up.", "Then everyone asks why {name} wanted it so badly." ]
    ],
    "vistaNightFew": [
      [ "There are {count} of them left up there.", "That's a lot of bedrooms nobody's using.", "I've turned the heating off in most." ],
      [ "They used to need three pots of tea.", "Now it's {count} cups, and everyone watches the kettle." ],
      [ "When it's only {count}, there's nobody left to hide behind.", "There are the curtains.", "I've checked the curtains." ],
      [ "The house was never built for {count}.", "You can hear a conscience from two floors down." ],
      [ "Down to {count}, and still so friendly.", "That's the part I'd find frightening." ],
      [ "With {count} left, everybody's somebody's favourite suspect.", "It's nice to be thought of." ],
      [ "I've stopped keeping up with the alliances.", "With {count} people, you just watch who passes the salt." ],
      [ "Only {count} toothbrushes now.", "It's a small thing.", "I notice the small things, it's practically my whole job." ]
    ],
    "vistaNightLong": [
      [ "We've been here so long I've named the ducks.", "After people who've left.", "There's quite a flotilla." ],
      [ "How many nights is it now?", "I've worn through a pair of gloves.", "They've worn through each other." ],
      [ "The first night, they dressed for dinner.", "Now it's blankets and accusations.", "I prefer it, honestly." ],
      [ "After this many days you stop hearing the clock.", "You start hearing what people leave out." ],
      [ "Nobody's spoken to the outside world in days.", "They've started calling this normal.", "I haven't corrected them." ],
      [ "I've known marriages shorter than this.", "Kinder, some of them.", "Not all." ]
    ],
    "vistaPotBig": [
      [ "There's {pot} in that pot.", "Look how politely they're all walking past it." ],
      [ "They've earned {pot} between them.", "Between them is the bit to worry about." ],
      [ "I went and visited the money tonight.", "All {pot} of it.", "It asked after the Faithful, which I thought was sweet." ],
      [ "You could do a lot with {pot}.", "New roof, new boat, new friends.", "They'll need the friends." ],
      [ "With {pot} in the pot, everybody's suddenly very attentive.", "It's like having a rich aunt with a cough." ],
      [ "They really have worked hard.", "It's {pot}, and every penny of it honest.", "That can't last." ],
      [ "I told the pot it had reached {pot}.", "It went a bit quiet.", "Money knows when it's about to cause trouble." ]
    ],
    "vistaPotSmall": [
      [ "The pot stands at {pot}.", "I say stands.", "It's more of a lean." ],
      [ "They've made {pot}.", "I've lost more than that down the back of a sofa." ],
      [ "I looked in the pot tonight.", "{pot}.", "I said there, there, and put the lid back on." ],
      [ "It's {pot}, all told.", "People have been betrayed for less.", "Not by anyone good." ],
      [ "All those hands, all those jobs, and {pot} to show for it.", "You do wonder what the hands were doing." ],
      [ "Split {pot} fairly and everyone gets a nice weekend.", "I've not heard anybody mention fairly." ],
      [ "The pot has {pot} in it, and a moth.", "I'm told the moth was there first." ]
    ],
    "vistaBreakfastFirst": [
      [ "First breakfast.", "They'll all come down looking at the chairs, not the food.", "The food is very good, so that's a shame." ],
      [ "Here's what I know about last night.", "Everything.", "Here's what I'm telling you.", "Porridge." ],
      [ "I've put out the good china.", "If anybody does get upset, I'd like it to match." ],
      [ "This is the walk I look forward to.", "Crisp air, hot coffee, and a question I won't answer." ],
      [ "They'll want to know if everybody got through the night.", "So would you.", "Walk faster." ],
      [ "On the first morning, people hug.", "By the third, they check each other for a pulse." ],
      [ "Is everybody alive, they'll say.", "They'll say it as a joke.", "It's a very useful joke." ],
      [ "I could have rung and told them everything.", "But then they'd miss breakfast, and I've cut the toast into triangles." ],
      [ "They were strangers yesterday.", "This morning they'll count each other like the good spoons." ],
      [ "I slept very well, thank you.", "I'm the only person here who's allowed to say that." ]
    ],
    "vistaBreakfast": [
      [ "Good morning.", "I know something you don't.", "It's very hard to walk normally." ],
      [ "The kettle's on, the toast is in and the chairs are out.", "How many we need is between me and the toast." ],
      [ "Did they all wake up?", "I'm not shouting it across a lawn.", "Come inside like everybody else." ],
      [ "There may be a space at the table this morning.", "There may not.", "I've made the same amount of porridge either way." ],
      [ "You'll notice my face is giving nothing away.", "I practised in the loch.", "The fish were none the wiser." ],
      [ "Nobody is late yet.", "Remember that feeling.", "It's the nicest part of the day." ],
      [ "Porridge is an honest breakfast.", "No surprises in it at all.", "That's why I serve it here, for balance." ],
      [ "I always scrape my boots before I go in.", "Whatever's happened, there's no need to ruin a carpet." ],
      [ "They'll look at the door, then each other, then the door again.", "It's better than tennis." ],
      [ "If it's bad news, I do a small sigh.", "If it's good news, I do the same small sigh.", "Fairness matters." ],
      [ "Somebody in there will say they slept like a baby.", "Babies wake up screaming every two hours." ],
      [ "I always ask how they'd like their eggs.", "They never know.", "They're too busy looking over my shoulder at the door." ],
      [ "Some hosts wait in the dining room.", "I like to come in late, smelling of outdoors and secrets." ],
      [ "Every morning I ask myself whether I should warn them.", "Every morning I have a croissant instead." ],
      [ "There's a lot of steam on the kitchen windows.", "That's tea.", "I'm almost sure that's tea." ],
      [ "The cook wants to know how many for breakfast.", "I said, surprise me.", "The cook said that's usually my job." ],
      [ "The bread's hot and the butter's soft.", "That's all you're getting out of me.", "It is very good butter." ],
      [ "Watch the first person through that door.", "Then watch who they look for." ],
      [ "Don't read anything into the coat.", "I'd wear black to a christening." ],
      [ "People are at their most honest before coffee.", "So we'd better hurry." ],
      [ "I've been up since five, pacing.", "It's not nerves.", "A good entrance deserves a run-up." ],
      [ "Toast goes cold so quickly in a castle.", "So do friendships.", "You can always make more toast." ]
    ],
    "vistaTableFirst": [
      [ "They've never sat at it before.", "It's only a table.", "I said that to the last lot, too." ],
      [ "It's round so that nobody sits at the head of it.", "It also means there's nowhere to look away." ],
      [ "In a few minutes they'll have to accuse somebody out loud.", "They've only just learned the names." ],
      [ "First round table.", "Everybody's rehearsed being calm.", "Nobody's rehearsed being told they're suspiciously calm." ],
      [ "They'll start by saying this is really difficult.", "It'll take them about four minutes to enjoy it." ],
      [ "Nobody wants to speak first in there.", "Quite right.", "Everybody else will remember who did." ],
      [ "They've been so polite to each other.", "I've put a round table in the way of that." ],
      [ "You'll see somebody point today.", "They'll do it with an open hand, to be nice.", "It's still pointing." ],
      [ "I'm told several of them have a gut feeling.", "It might be the kippers." ],
      [ "Until now it's been a holiday with chores.", "In there, somebody finally has to be rude." ]
    ],
    "vistaTable": [
      [ "Do you know the best thing about a round table?", "Everybody gets to sit next to a suspect." ],
      [ "They've got facts, feelings and a piece of chalk each.", "Guess which one does the damage." ],
      [ "Whoever talks the most today will look guilty.", "So will whoever talks the least.", "Do aim for the middle, and look guilty there." ],
      [ "They're about to be very fair to each other.", "It lasts until somebody says, no offence." ],
      [ "All that talking, one name, and somebody's coat by the door.", "Democracy is a beautiful thing from up here." ],
      [ "I polished that table myself.", "You can see your own face in it.", "Not everybody enjoys that." ],
      [ "The words trust me have been said at that table eighty-four times.", "I keep a tally.", "It's never once gone well." ],
      [ "Innocent people get flustered.", "Guilty people get flustered.", "It's a terrible system, and I wouldn't change it." ],
      [ "In a moment they'll all turn and look at one chair.", "I do hope whoever's in it has eaten." ],
      [ "Some of them have brought evidence.", "Somebody sneezed, somebody blinked, somebody was near a door.", "It's practically forensics." ],
      [ "Walk with me.", "I like to arrive just after they've stopped being nice." ],
      [ "I've heard some marvellous speeches in that room.", "The good ones made people cry.", "The really good ones were lies." ],
      [ "Everybody's got a name in mind.", "They'll swear they haven't.", "They'll swear it quite loudly." ],
      [ "They'll vote with their heads, they tell me.", "I've met the heads.", "I'd have gone with a coin." ],
      [ "There's a gust that comes off the loch right before a table.", "I call it an omen.", "The gardener calls it wind." ],
      [ "What's said at the round table stays at the round table.", "Apart from the person.", "They have to leave." ],
      [ "I never tell them when they've got it wrong.", "I never tell them when they've got it right.", "It drives them absolutely mad." ],
      [ "Take a breath before we go in.", "It's the last fresh air until somebody's been blamed." ]
    ],
    "vistaTableBody": [
      [ "{name} didn't finish that book.", "It's still open on the bed.", "I haven't the heart to say it was the butler." ],
      [ "They've lost {name}, and now they'd like to lose somebody else.", "Grief makes people very tidy." ],
      [ "A moment ago they were crying over {name}.", "Now they're sharpening the chalk." ],
      [ "{name} would have loved today.", "All those people saying nice things, and nobody interrupting." ],
      [ "Poor {name}.", "Gone before the toast.", "I've had the chair moved, because people will keep talking to it." ],
      [ "Somebody stood close enough to {name} to do it.", "Close enough to say hello.", "I expect they did say hello." ],
      [ "I'll miss {name}.", "I'll miss {name} right up until somebody starts shouting." ],
      [ "Everybody's got a story about where they were when {name} was poisoned.", "They're excellent stories.", "Two of them even match." ],
      [ "{name} is dead, and they all have questions.", "I've got one too.", "Who ate {name}'s porridge?" ],
      [ "They're doing this for {name}, they say.", "That's lovely.", "{name} would have settled for a food taster." ]
    ],
    "vistaTableQuiet": [
      [ "Everybody lived.", "You'd think they'd be pleased.", "They've never looked at each other with such disgust." ],
      [ "Nobody missing at breakfast.", "I had a speech ready.", "I've had to eat it with jam." ],
      [ "Nobody died in the night, so naturally they're all suspicious.", "There's no pleasing people." ],
      [ "Not one murder.", "I wore the black coat for nothing.", "Well, nearly nothing, it's a very good coat." ],
      [ "A peaceful night is bad for everybody.", "Nobody to mourn, nothing to point at.", "They'll have to make something up." ],
      [ "The dead are so useful at a round table.", "Without a fresh one, it's just people being rude." ],
      [ "They all came down this morning.", "Every last one of them, alive and buttering.", "It's made the whole house nervous." ],
      [ "No body today.", "The Faithful are calling that luck.", "I've asked them to stop, it's unlucky." ]
    ],
    "vistaTableShield": [
      [ "{name} should be dead.", "Instead, {name} had two helpings.", "That's what hard work does for you." ],
      [ "The poison went to {name}, and the shield sent it back.", "I do like good manners." ],
      [ "Somebody tried to kill {name} and failed.", "Now they've got to sit there and pass {name} the water." ],
      [ "{name} has talked about nothing else since breakfast.", "Nearly being murdered does wonders for the confidence." ],
      [ "Imagine being poisoned and still coming down for eggs.", "{name} managed it.", "I'd have stayed in bed and milked it." ],
      [ "{name} is alive, which somebody in there finds extremely inconvenient.", "They'll be saying how thrilled they are." ]
    ],
    "vistaTableLast": [
      [ "This is the last round table.", "They'll miss it.", "People miss toothache, if it goes on long enough." ],
      [ "One more name off the list, and then the fire.", "I've got matches in both pockets, just in case." ],
      [ "The last table is always the honest one.", "Nobody's got the strength left to be polite." ],
      [ "If they're wrong today, there's no other table to put it right.", "There's just a fire, and me, being very understanding." ],
      [ "So few chairs now.", "I've pushed them closer together.", "It's cosier, and you can see the sweat." ],
      [ "The last round table.", "Some of them have got very good at this.", "That ought to worry the others." ],
      [ "I'll be sorry to put that table away.", "It's seen such terrible decisions.", "I've grown quite fond of the varnish." ]
    ],
    "vistaFinale": [
      [ "It all ends at a fire.", "It's warm, it's pretty and it gets rid of things.", "I've always admired that." ],
      [ "Come on, they've lit it without me.", "I'd like to get there before anybody starts being noble." ],
      [ "They've come all this way together.", "Now each of them has to decide if they meant it." ],
      [ "A pouch, a flame and a straight answer.", "That's all I ask of anybody." ],
      [ "They could end it tonight and walk away friends.", "They could.", "I've brought a blanket, because I've met them." ],
      [ "Everybody out here wants to say, I trust you.", "Listen for the tiny gap before it." ],
      [ "You can smell the smoke from here.", "Pine, mostly.", "A bit of panic underneath." ],
      [ "The castle's behind us now.", "No more doors, no more corners.", "Just some people and a very unflattering light." ],
      [ "I've worn my best coat for this.", "Somebody might be about to lose everything.", "It's only polite." ],
      [ "At a table you can hide behind a good argument.", "At a fire, you've just got your face." ],
      [ "They keep telling me it was never about the money.", "I've asked them to say it again, slower." ],
      [ "This is the part I can't sleep before.", "People assume it's worry.", "It's appetite." ],
      [ "If they've got it right, I'll cry.", "If they've got it wrong, I'll cry, but I'll enjoy it more." ],
      [ "Someone told me they've got nothing left to hide.", "On the way to a bonfire.", "I thought, we'll see." ],
      [ "I never tell them what to do at the fire.", "I just hold the pouches and breathe loudly." ],
      [ "All those breakfasts, all those promises.", "It comes down to a pinch of powder and some nerve." ],
      [ "Mind the sparks.", "They get in your hair, your coat, your conscience." ],
      [ "Listen to how quiet they've gone.", "Nobody's asked me about the weather.", "They always ask me about the weather." ]
    ],
    "vistaFinaleWrong": [
      [ "The last person they banished was {name}.", "Faithful.", "And on that wave of brilliance, we go to the fire." ],
      [ "They got {name} wrong, and they know they got {name} wrong.", "Now watch them be sure about somebody else." ],
      [ "{name} should be walking down here with them.", "Instead there's a gap.", "They keep stepping round it." ],
      [ "I've had a card from {name}.", "It's very gracious.", "There's one word I had to look up." ],
      [ "Fresh from banishing a perfectly innocent {name}, here they come.", "I've moved the sharp things." ],
      [ "{name} told them the truth and went home for it.", "I expect somebody's learned something.", "I doubt it's the right person." ]
    ],
    "vistaFinaleRight": [
      [ "They caught {name}, just in time for the fire.", "A Traitor, right at the end.", "It's made them very brave or very silly." ],
      [ "After {name}, they think they can smell a Traitor.", "All I can smell is smoke." ],
      [ "{name} very nearly made it to this fire.", "A Traitor, that close to the warm.", "I felt the draught when the door shut." ],
      [ "So {name} was a Traitor.", "Is that the end of it?", "I only carry the pouches, don't look at me." ],
      [ "Getting {name} was magnificent.", "I nearly clapped.", "What they do next will tell us if it was luck." ],
      [ "They're still talking about catching {name}.", "They've told the story twice already.", "In the second one, everybody knew all along." ]
    ],
    "vistaFinalePotBig": [
      [ "I counted it again on the way down.", "{pot}.", "I whispered it to an owl, and the owl looked round." ],
      [ "There's {pot} waiting at that fire.", "It doesn't mind who takes it.", "Money's dreadful like that." ],
      [ "They'll tell you it was the friendships.", "It was {pot}.", "I was there." ],
      [ "Say {pot} to someone and watch their eyebrows.", "I've done it to all of them.", "It's my favourite hobby." ],
      [ "For {pot}, I'd lie to any one of you.", "I'd feel awful.", "I'd feel awful in a much bigger kitchen." ],
      [ "They made {pot} together.", "In a moment we'll find out what together means." ]
    ],
    "vistaFinalePotSmall": [
      [ "After all that, it's {pot}.", "They've lied, wept and dusted for it.", "Mostly dusted." ],
      [ "I wouldn't call {pot} a fortune.", "People will still look you in the eye and lie for it." ],
      [ "There's {pot} at the end of this path.", "I've seen people fight harder over a bread roll." ],
      [ "The prize is {pot}.", "I've asked the fire to look impressed.", "It's doing its best." ],
      [ "They'll remember tonight for the rest of their lives.", "They'll remember {pot} until about Easter." ],
      [ "Nobody ever betrayed a friend for {pot} and felt proud.", "I'm hoping to be surprised." ]
    ],
    "vistaStorm": [
      [ "That's thunder.", "I'd like to take credit for it.", "I'm going to take credit for it." ],
      [ "There's a storm sitting on the roof.", "I sent someone up to ask it to leave.", "They've joined it." ],
      [ "Every time the lightning goes, you can see who's at the window.", "It's better than a guest list." ],
      [ "Hold on to something.", "Not me, I'm holding on to the hat I should have worn." ],
      [ "The loch's coming over the wall.", "The trees are lying down.", "And they're in there arguing about who moved a chair." ],
      [ "You can hear the whole house groaning.", "That's the wind.", "The muttering is my house guests." ]
    ],
    "vistaRain": [
      [ "It's only rain.", "My hair has been through worse, and so has everyone in there." ],
      [ "This coat weighs more than I do now.", "If I go down in the mud, carry on without me." ],
      [ "They call this a soft day in the Highlands.", "I've been hit by softer furniture." ],
      [ "Everybody brings mud in when it's wet.", "You can follow a person from room to room.", "I just mention it." ],
      [ "These boots were sold to me as waterproof.", "That's a lie.", "I can always spot one, once it's too late." ],
      [ "Rain on the windows covers all sorts of sounds.", "Whispering, mostly.", "The odd unwise promise." ]
    ],
    "vistaSnow": [
      [ "Snow.", "It makes everything look innocent.", "I've asked it how it does that." ],
      [ "Fresh snow is such a gossip.", "Every footprint, there and back.", "Somebody's going to wish they could fly." ],
      [ "I can't feel my toes.", "I can't feel my face either, which is useful in my job." ],
      [ "Isn't it pretty?", "The road's closed, the gate's frozen and nobody can leave.", "So pretty." ],
      [ "Somebody's built a snowman by the gate.", "It's got a better alibi than most of them." ],
      [ "White lawn, black trees, one tiny host in too much knitwear.", "If I disappear, start with the drifts." ]
    ],
    "vistaFog": [
      [ "There was a castle here a minute ago.", "Keep hold of my sleeve.", "Not that sleeve, that's a hedge." ],
      [ "The mist came off the loch and straight up to the door.", "It didn't knock.", "I've had ruder guests, but not many." ],
      [ "I can't see the house, the path or my own feet.", "The Faithful have been living like this since they got here." ],
      [ "Somebody waved to me through the mist.", "I waved back.", "I've been told since that everyone was indoors." ],
      [ "Fog is marvellous.", "You can have a whole conversation out here and deny it." ],
      [ "Listen.", "You hear everything in a fog.", "A gate, a cough, somebody changing their story." ]
    ],
    "vistaOvercast": [
      [ "Grey sky, grey loch, grey stone.", "The most colourful thing for miles is somebody's alibi." ],
      [ "It can't decide whether to rain.", "It's just hanging there looking shifty.", "It'd fit in beautifully indoors." ],
      [ "There's not a shadow anywhere under a sky like this.", "It's a shame.", "I was hoping to lurk." ],
      [ "That sky's been promising something for hours.", "I know the feeling.", "I've got a whole castle of it." ],
      [ "The cloud's right down on the chimneys.", "I like it low.", "It stops people looking up and feeling hopeful." ],
      [ "No drama in that sky at all.", "Not a flicker.", "Don't worry, I've brought my own." ]
    ],
    "vistaClear": [
      [ "Not a cloud.", "You can see for thirty miles.", "They can't see past the end of the table." ],
      [ "What a view.", "When it's this clear, you can see everyone's motives." ],
      [ "It's completely clear out here.", "Make the most of that.", "It stops at the front door." ],
      [ "Beautiful, isn't it?", "I don't trust it.", "The loch only goes this still when it's listening." ],
      [ "A lovely clear sky makes people want to be good.", "It wears off by the second flight of stairs." ],
      [ "You couldn't ask for better.", "Clean air, big sky, no witnesses.", "Neighbours, I mean.", "No neighbours." ]
    ]
  };

  /* ---------------- the old table script ----------------
     These were the bots' lines, and then briefly a menu of things you
     could say. The round table has three microphones on it now, and a
     list of pre-written opinions is what you build for players who
     cannot talk to each other. Nothing in the game reads either of
     these any more.

     They are kept because `dialogue-editor.html` loads this file and
     edits them, and because a show that grows a written-dialogue mode
     later would want them back. If that never happens, delete both. */

  const TABLE = [
    { id: 't-quiet', text: '{name} has been very quiet. That is usually something.', accuse: true },
    { id: 't-keen', text: 'I think {name} was a bit too keen to agree with everyone out there.', accuse: true },
    { id: 't-watch', text: 'I watched {name} all day in that house. I did not like what I saw.', accuse: true },
    { id: 't-name', text: 'If I had to say a name right now it would be {name}. I am sorry.', accuse: true },
    { id: 't-trust', text: 'I trust {name}. I do not know why, and that worries me.', accuse: true },
    { id: 't-late', text: '{name} was the last one to say anything last time. I noticed.', accuse: true },
    { id: 't-defend', text: 'You are all looking at me. I would like it noted that I have done nothing.', accuse: false },
    { id: 't-lost', text: 'Honestly? I have no idea. None. I am guessing like everybody else.', accuse: false },
    { id: 't-money', text: 'I think we should talk about the money and stop talking about each other.', accuse: false },
    { id: 't-feel', text: 'Something is off tonight. I have felt it since the hill.', accuse: false },
    { id: 't-none', text: 'What if there is nobody? What if we are all just Faithfuls being horrible?', accuse: false },
    { id: 't-ready', text: 'When we get to that fire I will know. I will.', accuse: false },
  ];

  /* What you can say. Three, and they are choices about how you want to
     be seen rather than moves with an effect — the bots read them, and
     nothing else does. */
  const YOU = [
    { id: 'y-accuse', label: 'Point at somebody',
      text: 'I have been watching {name}, and I do not believe a word of it.' },
    { id: 'y-hold', label: 'Give nothing away',
      text: 'I am not naming anyone yet. I want to see who goes where tomorrow.' },
    { id: 'y-open', label: 'Say you are lost',
      text: 'I genuinely do not know. I would rather say that than pretend.' },
  ];

  /* ---------------- picking and filling ---------------- */

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function fill(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, (m, k) =>
      (vars && vars[k] !== undefined && vars[k] !== null) ? String(vars[k]) : '');
  }

  /* A set is a list of takes; a take is a list of sentences. Returns one
     beat for the whole take: every beat is its own voice read, and each
     read pays a second and a half of start-up and hold that nobody hears
     as drama, only as a gap. The voice still pauses at the full stops.
     `split` gives one beat per sentence, for a caller that cuts between
     them. */
  function beats(setName, vars, seed, opts) {
    const set = SETS[setName];
    if (!set || !set.length) return [];
    const r = U.makeRng((((seed || 0) ^ hash(setName)) >>> 0) || 1);
    const take = set[Math.floor(r() * set.length)];
    const said = take.map(t => fill(t, vars)).filter(Boolean);
    if (opts && opts.split) return said.map(text => ({ text }));
    return said.length ? [{ text: said.join(' ') }] : [];
  }

  const line = (setName, vars, seed) =>
    beats(setName, vars, seed).map(b => b.text).join(' ');

  /* ---------------- the walk outside ----------------
     `vista(to, state, seed)` is what she says on the way into a room:
     an array of `{ text }`, one short sentence each, two to four of
     them. `to` is the room being entered (tasks, night, breakfast,
     table or finale), `state` is `Session.state` and `seed` is the
     run's own seed, the same one all night. It remembers nothing and
     writes nothing, so every browser that asks gets the same words and
     somebody who joined late does too.

     No take comes up twice in a game, and that has to be true without a
     memory. So each set belongs to one destination (the weather to one
     destination a day), its takes are put in an order by the seed, and
     the place in that order is something that can only go up: the day,
     or how many times the thing has happened. A set that has run out is
     passed over.

     PUBLIC ONLY. What is read here is what is on the wire and has been
     said aloud. Into breakfast it is less than that: the day, the seed
     and the sky, and nothing at all about anybody, because a count or a
     name read a moment too late would be the murder. */

  const VISTA_FIRE_AT = 4;     // Session.FINALE_AT: this few left is the fire
  const VISTA_MAX_DAYS = 12;   // Session's guard on the length of a game
  const VISTA_SKY = { storm: 'vistaStorm', rain: 'vistaRain', snow: 'vistaSnow',
                      fog: 'vistaFog', mist: 'vistaFog', overcast: 'vistaOvercast', clear: 'vistaClear' };
  const VISTA_GENERAL = { tasks: 'vistaTasks', night: 'vistaNight', breakfast: 'vistaBreakfast',
                          table: 'vistaTable', finale: 'vistaFinale' };
  const COUNT_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  const vistaRng = (seed, salt) => U.makeRng(((((seed | 0) ^ hash(salt)) >>> 0) || 1));

  /* The nth take of a set, in this seed's order; null once it has run out. */
  function nthTake(setName, n, seed) {
    const set = SETS[setName];
    if (!set || !(n >= 0) || n >= set.length) return null;
    const r = vistaRng(seed, setName + ':order');
    const order = set.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return set[order[n]];
  }

  /* Today's sky, if today is a day she mentions it on the way into `to`.
     The first day is never one of them, and she does not say what a
     clear or a grey sky looks like in the dark. */
  function vistaSky(to, day, seed) {
    if (day < 1 || typeof Weather === 'undefined' || !Weather.forDay) return null;
    const kind = Weather.forDay(seed, day);
    const set = VISTA_SKY[kind];
    if (!set) return null;
    const at = kind === 'clear' || kind === 'overcast'
      ? ['tasks', 'breakfast', 'table'] : ['tasks', 'night', 'breakfast', 'table'];
    if (at[Math.floor(vistaRng(seed, 'vista:sky:' + day)() * at.length)] !== to) return null;
    let n = 0;
    for (let d = 1; d < day; d++) if (VISTA_SKY[Weather.forDay(seed, d)] === set) n++;
    return { set, n, p: 1 };
  }

  /* Everything that is true today and could be talked about, the most
     particular first. `n` is the place in the set's order, `p` how
     likely she is to bring it up. */
  function vistaTopics(to, s, seed) {
    const day = Math.max(0, s.day | 0);
    const out = [];
    const add = (set, n, p, vars) => out.push({ set, n, p, vars });
    // the sky is the run's, whatever seed the caller chose the words by
    const over = Number.isFinite(s.seed) ? s.seed : seed;
    const sky = () => { const w = vistaSky(to, day, over); if (w) out.push(w); };

    // before anything about anybody is read
    if (to === 'breakfast') {
      if (day === 0) add('vistaBreakfastFirst', 0, 1);
      sky();
      return out;
    }

    // whoever was left on the shore was not sent home by a table
    const banished = (s.banished || []).filter(b => !b.ashore), murdered = s.murdered || [];
    const left = (s.players || []).filter(p => p.alive).length;
    const last = left <= VISTA_FIRE_AT + 1 || day + 1 >= VISTA_MAX_DAYS;

    /* The latest to be sent home, on `d`, by what the room was told. A
       role is only ever read off the public record, and with roles
       hidden it is not read even from there. */
    const told = (b) => (b.exposed ? 'exposed'
      : !s.hideRoles && (b.role === 'traitor' || b.role === 'faithful') ? b.role : 'veiled');
    const sentHome = (d) => {
      const i = banished.map(b => b.day === d).lastIndexOf(true);
      if (i < 0) return null;
      const how = told(banished[i]);
      return { how, name: banished[i].name, n: banished.slice(0, i).filter(b => told(b) === how).length };
    };
    /* Money is big or small by the head, for each person who started and
       each day worked (seven jobs each is a good day, three and a half a
       lazy one), and then only if it would sound it said aloud. */
    const pot = Math.max(0, s.pot | 0);
    const share = pot / Math.max(1, (s.players || []).length * (day + 1));
    const purse = share >= 3500 && pot >= 30000 ? 'Big' : pot && share < 1800 && pot <= 30000 ? 'Small' : null;

    if (to === 'tasks') {
      if (day === 0) { add('vistaTasksFirst', 0, 1); return out; }
      if (last) add('vistaLastDay', day - 1, 0.6);
      const gone = sentHome(day - 1);
      if (!gone) add('vistaAfterNobody', day - 1, 0.7);
      else {
        add({ exposed: 'vistaAfterExposed', faithful: 'vistaAfterFaithful',
              traitor: 'vistaAfterTraitor', veiled: 'vistaAfterVeiled' }[gone.how],
            gone.n, 0.7, { name: gone.name });
      }
      if (s.twist && s.twist.day === day) add('vistaTwist', (s.twistsUsed || []).filter(t => t.day < day).length, 0.5);
      sky();
    } else if (to === 'night') {
      if (day === 0) { add('vistaNightFirst', 0, 1); return out; }
      if (s.shield && s.shield.day === day) add('vistaNightShield', day - 1, 0.35, { name: s.shield.name });
      if (left <= VISTA_FIRE_AT + 1 && left > 1) add('vistaNightFew', day - 1, 0.5, { count: COUNT_WORDS[left] });
      sky();
      if (purse) add('vistaPot' + purse, day - 1, 0.3, { pot: U.money(pot) });
      if (day >= 4) add('vistaNightLong', day - 4, 0.4);
    } else if (to === 'table') {
      const b = s.breakfast && s.breakfast.day === day && s.breakfast.revealed ? s.breakfast : null;
      if (day === 0) add('vistaTableFirst', 0, 0.6);
      else if (last) add('vistaTableLast', day - 1, 0.6);
      const dead = murdered.filter(m => m.day === day)[0];
      if (b && b.shieldName) add('vistaTableShield', day, 0.8, { name: b.shieldName });
      else if (dead) add('vistaTableBody', murdered.indexOf(dead), 0.65, { name: dead.name });
      else if (b && !b.victim) add('vistaTableQuiet', day, 0.7);
      sky();
    } else if (to === 'finale') {
      const gone = sentHome(day);
      if (gone && gone.how === 'faithful') add('vistaFinaleWrong', 0, 0.45, { name: gone.name });
      if (gone && (gone.how === 'traitor' || gone.how === 'exposed')) add('vistaFinaleRight', 0, 0.45, { name: gone.name });
      if (purse) add('vistaFinalePot' + purse, 0, 0.4, { pot: U.money(pot) });
    }
    return out;
  }

  /* Which set she speaks from and the words, for a caller (or a test)
     that wants to know why. */
  function vistaPick(to, state, seed) {
    const general = VISTA_GENERAL[to];
    if (!general) return null;
    const s = state || {};
    const run = Number.isFinite(seed) ? seed : (s.seed | 0);
    const day = Math.max(0, s.day | 0);
    const r = vistaRng(run, 'vista:' + to + ':' + day);
    for (const t of vistaTopics(to, s, run)) {
      const wants = r() < t.p;
      const take = wants ? nthTake(t.set, t.n, run) : null;
      if (take) return { set: t.set, said: take.map(x => fill(x, t.vars)) };
    }
    const pool = SETS[general].length;
    return { set: general, said: nthTake(general, to === 'finale' ? 0 : day % pool, run).slice() };
  }

  function vista(to, state, seed) {
    const p = vistaPick(to, state, seed);
    return p ? p.said.map(text => ({ text })) : [];
  }

  const has = (setName) => !!SETS[setName];

  /* What only one screen may hear. Everything else Claudia says, she
     says to the room — which matters once she is a live AI voice, since
     then the room is exactly who hears it. */
  const PRIVATE = new Set(['roleTraitor', 'roleFaithful', 'traitorPartner', 'poisonYou', 'poisonPartner',
    'murderedYou', 'recruitOffer', 'recruitedYou', 'recruitAccepted', 'recruitRefused', 'recruitDeclined', 'recruitExpired', 'recruitSilence', 'conclaveOpen', 'conclaveAgree',
    'conclaveRecruit', 'conclaveDone', 'nightFaithful', 'wiseYou', 'wiseTraitor', 'clueYou']);
  /* A "You" twin is the second-person version of a public line: the room
     hears the third-person one, and the person it is about reads theirs. */
  const baseOf = (setName) => (setName && setName.endsWith('You') && SETS[setName.slice(0, -3)]
    ? setName.slice(0, -3) : setName);
  const isPublic = (setName) => !!setName && !PRIVATE.has(setName) && !PRIVATE.has(baseOf(setName));

  return { SETS, TABLE, YOU, beats, line, vista, vistaPick, fill, has, isPublic, baseOf, PRIVATE };
})();
