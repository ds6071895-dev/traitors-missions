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
   playing. `test/claudia-lines.test.js` holds the line.
------------------------------------------------------------------ */
const ClaudiaLines = (() => {

  const SETS = {
    "floorOpen": [
      [ "One at a time.", "Thirty seconds each. Nobody interrupts." ],
      [ "The room goes round.", "Thirty seconds. Use them." ],
      [ "One voice at a time.", "Half a minute each. Then a decision." ]
    ],
    "floorOpenAgain": [
      [ "Again. One at a time." ],
      [ "Round once more.", "Make it count." ],
      [ "Thirty seconds each. Again." ]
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
    "roleIntroMaybe": [
      [ "Among the {count} of you, there may be Traitors.", "There may be none at all." ],
      [ "Tonight there may be Traitors here.", "Or none. Trust nobody." ]
    ],
    "roleIntroTwo": [
      [ "Among the {count} of you, there are two Traitors." ],
      [ "Two of you are Traitors.", "They are about to meet." ]
    ],
    "traitorPartner": [
      [ "You are not alone.", "Your fellow Traitor is {name}." ],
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
      [ "Goodnight, everybody.", "Sleep well. If you can." ]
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
      [ "You lost one of your own.", "Offer a Faithful their seat." ]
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
      [ "The Traitors want you.", "Join them, or sleep." ],
      [ "The Traitors would like you to join them.", "Yes, or no?" ]
    ],
    "recruitedYou": [
      [ "Welcome to the Traitors.", "You are one of them now." ],
      [ "Welcome to the Traitors.", "There is no going back." ]
    ],
    "recruitAccepted": [
      [ "{name} said yes.", "There are more of you now." ],
      [ "{name} has taken the seat.", "Welcome your new Traitor." ]
    ],
    "recruitRefused": [
      [ "{name} said no.", "Pray they keep it to themselves." ],
      [ "{name} refused you.", "The seat stays empty." ]
    ],
    "breakfastOpen": [
      [ "Good morning.", "Not all of you will come down." ],
      [ "Breakfast.", "Let us see who made it." ],
      [ "Morning.", "Count the chairs." ],
      [ "Come down.", "Slowly." ],
      [ "Good morning, everybody.", "Who will walk through that door?" ],
      [ "Morning, all.", "Breakfast is served. Not everybody will eat." ]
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
    "historyOpen": [
      [ "Now.", "Let me tell you what really happened." ],
      [ "And now, the truth.", "All of it." ]
    ],
    "closest": [
      [ "Closest to the truth: {name}." ],
      [ "{name} saw it first." ]
    ],
    "closestNone": [
      [ "Not one of you saw it coming." ]
    ],
    "breakfastSend": [
      [ "Eat.", "Then the round table." ],
      [ "Finish your coffee.", "The round table is waiting." ],
      [ "Bring what you saw yesterday.", "The round table, now." ]
    ],
    "tableOpen": [
      [ "Sit.", "Somebody here is a Traitor. Who saw something?" ],
      [ "Take your seats.", "Somebody saw something. Speak." ],
      [ "Sit down.", "Who was where? Talk." ],
      [ "Welcome to the round table.", "Somebody here is a Traitor. Discuss." ],
      [ "Please, take your seats.", "Let the round table begin." ]
    ],
    "tableFloor": [
      [ "The floor is yours." ]
    ],
    "tableOpenBody": [
      [ "Sit.", "{name} was poisoned yesterday. Who saw it?" ],
      [ "Take your seats.", "Who stood next to {name} yesterday?" ],
      [ "Sit down.", "{name} is dead. Somebody here did it." ],
      [ "Welcome to the round table.", "{name} was murdered. Somebody here did it." ]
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
      [ "{name}.", "I am so sorry. You have been banished." ]
    ],
    "banishNameYou": [
      [ "The table has spoken.", "You have been banished." ]
    ],
    "lastWords": [
      [ "{name}. Before you go.", "Who are you?" ],
      [ "{name}.", "Tell them what you are." ],
      [ "{name}. Please tell us.", "Are you a Faithful, or a Traitor?" ],
      [ "{name}, before you go.", "Faithful, or Traitor?" ]
    ],
    "lastWordsYou": [
      [ "Before you go.", "Tell them who you are." ],
      [ "Please tell the group.", "Are you a Faithful, or a Traitor?" ]
    ],
    "banishedTraitor": [
      [ "{name}...", "was a Traitor." ],
      [ "{name} was a Traitor.", "Do not get comfortable." ],
      [ "A Traitor.", "Finally." ],
      [ "Oh my goodness.", "{name} was a Traitor." ],
      [ "A Traitor.", "Well done, Faithfuls. Well done." ]
    ],
    "banishedFaithful": [
      [ "{name}...", "was Faithful." ],
      [ "{name} was Faithful.", "The Traitors thank you." ],
      [ "Faithful.", "You sent home an innocent." ],
      [ "Oh no.", "{name} was a Faithful." ],
      [ "A Faithful.", "Traitors, you must be delighted." ]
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
      [ "The castle is yours for {time}.", "Most jobs wins the shield. Watch who gets close." ]
    ],
    "tasksOpen": [
      [ "Another day. {count} of you.", "The jobs are waiting. So is the poison." ],
      [ "{Time}. Most jobs wins the shield.", "Work, and watch." ],
      [ "Back to work.", "Somebody is carrying it again." ],
      [ "{count} left.", "One of them has poison." ],
      [ "Good morning, all.", "Off you go. Fill that pot." ]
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
      [ "{Time}. Fewer of you. Same poison." ]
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
      [ "The game is over.", "But you will not leave not knowing." ]
    ],
    "endPouchesCaught": [
      [ "One Traitor accounted for." ]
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

  const has = (setName) => !!SETS[setName];

  /* What only one screen may hear. Everything else Claudia says, she
     says to the room — which matters once she is a live AI voice, since
     then the room is exactly who hears it. */
  const PRIVATE = new Set(['roleTraitor', 'roleFaithful', 'traitorPartner', 'poisonYou', 'poisonPartner',
    'murderedYou', 'recruitOffer', 'recruitedYou', 'recruitAccepted', 'recruitRefused', 'conclaveOpen', 'conclaveAgree',
    'conclaveRecruit', 'conclaveDone', 'nightFaithful', 'wiseYou', 'wiseTraitor', 'clueYou']);
  /* A "You" twin is the second-person version of a public line: the room
     hears the third-person one, and the person it is about reads theirs. */
  const baseOf = (setName) => (setName && setName.endsWith('You') && SETS[setName.slice(0, -3)]
    ? setName.slice(0, -3) : setName);
  const isPublic = (setName) => !!setName && !PRIVATE.has(setName) && !PRIVATE.has(baseOf(setName));

  return { SETS, TABLE, YOU, beats, line, fill, has, isPublic, baseOf, PRIVATE };
})();
