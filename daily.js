// Quote of the Day + Logic Question of the Day.
// One of each per day, picked from the lists below by the date, so everyone sees the same one
// and it changes automatically at midnight. To add more, just add a new line to a list.
// Any element with data-daily="quote" or data-daily="logic" on a page gets filled in.
(() => {
  const QUOTES = `
"The unexamined life is not worth living." — Socrates
"He who has a why to live can bear almost any how." — Friedrich Nietzsche
"Life can only be understood backwards, but it must be lived forwards." — Søren Kierkegaard
"The only constant in life is change." — Heraclitus
"Knowing yourself is the beginning of all wisdom." — Aristotle
"We suffer more often in imagination than in reality." — Seneca
"It is not that we have a short time to live, but that we waste much of it." — Seneca
"The obstacle is the way." — Marcus Aurelius
"Man is condemned to be free." — Jean-Paul Sartre
"I think, therefore I am." — René Descartes
"Not all those who wander are lost." — J.R.R. Tolkien
"There is nothing either good or bad, but thinking makes it so." — William Shakespeare
"To thine own self be true." — William Shakespeare
"We are such stuff as dreams are made on." — William Shakespeare
"Hell is other people." — Jean-Paul Sartre
"The heart has its reasons which reason knows nothing of." — Blaise Pascal
"Happiness depends upon ourselves." — Aristotle
"The journey of a thousand miles begins with a single step." — Lao Tzu
"Knowing others is intelligence; knowing yourself is true wisdom." — Lao Tzu
"Nature does not hurry, yet everything is accomplished." — Lao Tzu
"It always seems impossible until it's done." — Nelson Mandela
"Turn your wounds into wisdom." — Oprah Winfrey
"The only way out is through." — Robert Frost
"In the middle of difficulty lies opportunity." — Albert Einstein
"Imagination is more important than knowledge." — Albert Einstein
"Great minds discuss ideas; average minds discuss events; small minds discuss people." — Often attributed to Eleanor Roosevelt
"The future belongs to those who believe in the beauty of their dreams." — Eleanor Roosevelt
"No act of kindness, no matter how small, is ever wasted." — Aesop
"Be yourself; everyone else is already taken." — Oscar Wilde
"We are all in the gutter, but some of us are looking at the stars." — Oscar Wilde
"Experience is simply the name we give our mistakes." — Oscar Wilde
"To live is the rarest thing in the world. Most people exist, that is all." — Oscar Wilde
"I can resist everything except temptation." — Oscar Wilde
"The truth is rarely pure and never simple." — Oscar Wilde
"Every saint has a past, and every sinner has a future." — Oscar Wilde
"You must be the change you wish to see in the world." — Mahatma Gandhi
"An eye for an eye only ends up making the whole world blind." — Mahatma Gandhi
"Where there is love there is life." — Mahatma Gandhi
"The best way out is always through." — Robert Frost
"Two roads diverged in a wood, and I— I took the one less traveled by." — Robert Frost
"Hope is a waking dream." — Aristotle
"Even the darkest night will end and the sun will rise." — Victor Hugo
"Nothing is so painful to the human mind as a great and sudden change." — Mary Shelley
"Beware; for I am fearless, and therefore powerful." — Mary Shelley
"There is no charm equal to tenderness of heart." — Jane Austen
"It is a truth universally acknowledged..." — Jane Austen
"I am no bird; and no net ensnares me." — Charlotte Brontë
"Whatever our souls are made of, his and mine are the same." — Emily Brontë
"The world breaks everyone, and afterward, many are strong at the broken places." — Ernest Hemingway
"There is no friend as loyal as a book." — Ernest Hemingway
"Courage is grace under pressure." — Ernest Hemingway
"The most wasted of days is one without laughter." — E.E. Cummings
"It takes courage to grow up and become who you really are." — E.E. Cummings
"Hope is the thing with feathers that perches in the soul." — Emily Dickinson
"Forever is composed of nows." — Emily Dickinson
"That it will never come again is what makes life so sweet." — Emily Dickinson
"I dwell in possibility." — Emily Dickinson
"There is no greater agony than bearing an untold story inside you." — Maya Angelou
"Nothing will work unless you do." — Maya Angelou
"Try to be a rainbow in someone's cloud." — Maya Angelou
"If you tell the truth, you don't have to remember anything." — Mark Twain
"The secret of getting ahead is getting started." — Mark Twain
"Kindness is a language which the deaf can hear and the blind can see." — Mark Twain
"The two most important days in your life are the day you are born and the day you find out why." — Often attributed to Mark Twain
"It is never too late to be what you might have been." — Often attributed to George Eliot
"Our doubts are traitors, and make us lose the good we oft might win." — William Shakespeare
"All the world's a stage, and all the men and women merely players." — William Shakespeare
"Brevity is the soul of wit." — William Shakespeare
"There is nothing more truly artistic than to love people." — Vincent van Gogh
"I dream my painting and I paint my dream." — Vincent van Gogh
"What is done in love is done well." — Vincent van Gogh
"Art washes away from the soul the dust of everyday life." — Pablo Picasso
"Everything you can imagine is real." — Pablo Picasso
"The purpose of our lives is to be happy." — Dalai Lama
"Be kind whenever possible. It is always possible." — Dalai Lama
"The quieter you become, the more you can hear." — Ram Dass
"If you are going through hell, keep going." — Winston Churchill
"Success is not final, failure is not fatal." — Winston Churchill
"We make a living by what we get, but we make a life by what we give." — Winston Churchill
"History will be kind to me, for I intend to write it." — Winston Churchill
"The only true wisdom is in knowing you know nothing." — Socrates
"The mind is everything. What you think you become." — Often attributed to Buddha
"Three things cannot be long hidden: the sun, the moon, and the truth." — Often attributed to Buddha
"Thousands of candles can be lit from a single candle." — Often attributed to Buddha
"What we think, we become." — Buddha
"A smooth sea never made a skilled sailor." — Often attributed to Franklin D. Roosevelt
"The only thing we have to fear is fear itself." — Franklin D. Roosevelt
"Happiness is not something ready-made. It comes from your own actions." — Dalai Lama
"Do what you can, with what you have, where you are." — Theodore Roosevelt
"Believe you can and you're halfway there." — Theodore Roosevelt
"It does not matter how slowly you go as long as you do not stop." — Confucius
"Real knowledge is to know the extent of one's ignorance." — Confucius
"The man who moves a mountain begins by carrying away small stones." — Confucius
"A journey is best measured in friends, rather than miles." — Tim Cahill
"Some infinities are bigger than other infinities." — John Green
"We accept the love we think we deserve." — Stephen Chbosky
"And in that moment, I swear we were infinite." — Stephen Chbosky
"It is our choices that show what we truly are, far more than our abilities." — J.K. Rowling
"Happiness can be found even in the darkest of times, if one only remembers to turn on the light." — J.K. Rowling
"All we have to decide is what to do with the time that is given us." — J.R.R. Tolkien
`;

  const LOGIC = `
A farmer has 17 sheep. All but 9 run away. How many are left?
What comes next: 2, 4, 8, 16, 32, ___?
If you overtake the person in second place in a race, what place are you in?
A rooster lays an egg on top of a roof. Which side does the egg roll down?
Two fathers and two sons go fishing. They catch three fish, and each gets one. How is this possible?
A plane crashes on the border between two countries. Where do they bury the survivors?
If 5 machines make 5 products in 5 minutes, how long do 100 machines take to make 100 products?
What weighs more: a pound of feathers or a pound of bricks?
A doctor gives you three pills and tells you to take one every 30 minutes. How long will they last?
What can travel around the world while staying in one corner?
A clock shows 3:15. What is the angle between its hour and minute hands?
If yesterday was tomorrow, today would be Friday. What day is today?
A number is doubled, then increased by 10, giving 30. What is the number?
What comes next: 1, 1, 2, 3, 5, 8, 13, ___?
There are 10 candles burning. You blow out 3. How many candles remain?
A man walks into a room with a match, a candle, a lamp, and a fireplace. What does he light first?
If all roses are flowers and some flowers fade quickly, must some roses fade quickly?
You have 8 identical-looking balls, but one is heavier. How can you find it using only two weighings on a balance scale?
A basket contains 6 apples. Six people each take one apple, but one apple remains in the basket. How?
What is the next number: 3, 6, 11, 18, 27, ___?
Three switches are outside a closed room. One controls a light bulb inside. You may operate the switches however you want, but enter the room only once. How do you identify the correct switch?
A man has four daughters. Each daughter has one brother. How many children does he have?
If 2 cats catch 2 mice in 2 minutes, how many cats are needed to catch 100 mice in 100 minutes?
What number comes next: 1, 4, 9, 16, 25, ___?
A father is 40 years old and his son is 10. In how many years will the father be twice as old as his son?
You have a 3-liter jug and a 5-liter jug. How can you measure exactly 4 liters?
A man looks at a photograph and says, "Brothers and sisters I have none, but this man's father is my father's son." Who is in the photograph?
If every Zorp is a Blip, and every Blip is a Glorp, must every Zorp be a Glorp?
What comes next: 100, 90, 81, 73, 66, ___?
A train travels 60 miles in one hour. How far does it travel in 30 minutes?
There are three boxes labeled Apples, Oranges, and Mixed. Every label is incorrect. You may take one fruit from one box. How can you correctly label all three boxes?
A snail climbs 3 meters during the day and slips 2 meters at night. How many days does it take to climb a 10-meter wall?
If you have 12 socks in a drawer, 6 black and 6 white, how many must you take out in the dark to guarantee a matching pair?
A man is standing in the rain without an umbrella or hat, but not a single hair on his head gets wet. Why?
What comes next: 2, 6, 12, 20, 30, ___?
If 3 pencils cost $1.50, how much do 12 pencils cost?
You have 9 coins, one of which is lighter. How can you find it in two weighings?
A room has four corners. In each corner sits a cat. Each cat sees three cats. How many cats are there?
If all squares are rectangles, are all rectangles squares?
What is the smallest positive whole number divisible by both 6 and 8?
A family has two children. At least one is a boy. What is the probability that both children are boys, assuming each child is equally likely to be a boy or girl?
You have 100 doors, all initially closed. You walk past them 100 times. On pass 1, you toggle every door; on pass 2, every second door; on pass 3, every third door, and so on. Which doors remain open?
A farmer needs to cross a river with a fox, a chicken, and a bag of grain. His boat holds only him and one item. How can he transport everything safely?
What comes next: 1, 2, 6, 24, 120, ___?
If five people shake hands with everyone else exactly once, how many handshakes occur?
A number multiplied by itself equals 144. What are the possible numbers?
You have 10 identical-looking coins. One is counterfeit and heavier. What is the minimum number of balance-scale weighings needed to guarantee finding it?
A person has 10 fingers. How many fingers do 10 people have?
If today is Wednesday, what day will it be 100 days from now?
What comes next: 1, 8, 27, 64, 125, ___?
A man is found dead in a room with a puddle of water and broken glass. What happened?
You have two ropes. Each takes exactly one hour to burn, but they burn unevenly. How can you measure exactly 45 minutes?
There are 25 horses and 5 racing tracks. You can race only 5 horses at a time and have no stopwatch. What is the minimum number of races needed to determine the three fastest horses?
If some A are B, and all B are C, what must be true about some A?
What comes next: 11, 21, 1211, 111221, 312211, ___?
A snail is at the bottom of a 20-meter well. It climbs 5 meters during the day and slips 4 meters at night. How many days until it escapes?
You have 3 boxes, one containing gold. Each box has a statement, and exactly one statement is true. Box A says gold is in B. Box B says gold is not in B. Box C says gold is not in A. Which box contains gold?
A man lives on the 20th floor. Every morning he takes the elevator down. When he returns, he takes it to the 10th floor and walks the rest, except on rainy days. Why?
A father and son are in a car accident. The father dies, and the son is taken to surgery. The surgeon says, "I cannot operate; he is my son." How is this possible?
What is the next number: 4, 9, 19, 39, 79, ___?
You have 100 coins. Ten are heads-up and 90 are tails-up. You are blindfolded. How can you divide them into two piles with the same number of heads?
A man pushes his car to a hotel and immediately realizes he is bankrupt. Why?
If 6 workers build 6 walls in 6 days, how many days would 12 workers take to build 12 walls at the same rate?
There are 7 people in a room. Everyone shakes hands with everyone else once. How many handshakes happen?
What comes next: 1, 3, 7, 15, 31, ___?
A farmer has 30 cows. All but 7 die. How many survive?
You have a 4-minute hourglass and a 7-minute hourglass. How can you measure exactly 9 minutes?
If a statement says, "This sentence is false," can it be true or false without contradiction?
Three people pay $30 for a hotel room. The hotel returns $5, but the bellhop keeps $2 and gives them $3. Each person effectively paid $9, totaling $27. The bellhop has $2. Where is the missing dollar?
A man has 53 socks: 21 blue, 15 black, and 17 red. How many must he take out in the dark to guarantee at least one matching pair?
A sequence begins 1, 2, 4, 8, 16. What is the 20th term?
You have 5 bags of gold coins. One bag contains coins weighing 9 grams each, while the others contain coins weighing 10 grams each. You have one digital weighing opportunity. How can you identify the lighter bag?
There are 100 prisoners and 100 boxes. Each box contains one prisoner's number. Each prisoner may open 50 boxes. They all need to find their own number to survive. Can they develop a strategy that gives them a surprisingly high chance of success?
A man says, "If yesterday were tomorrow, today would be Friday." What day is today?
You have 3 light bulbs and 3 switches. Each switch controls exactly one bulb. You can enter the bulb room only once. How do you match them?
What comes next: 2, 3, 5, 7, 11, 13, ___?
A father is four times as old as his son. In 20 years, he will be twice as old. How old are they now?
You have 8 balls. One is heavier. What is the minimum number of balance-scale weighings needed to find it?
If every student in a class studies math or science, and 20 study math, 15 study science, and 5 study both, how many students are there?
A person has 3 switches and 3 doors. Each switch opens one door, but you can test only one switch. How can you determine which switch opens which door?
You have a chessboard with two opposite corners removed. Can you cover the remaining board with 31 dominoes, each covering two adjacent squares?
There are 100 prisoners standing in a circle. Every second prisoner is eliminated until one remains. Where should the first prisoner stand to survive?
A clock loses 10 minutes every hour. If it is set correctly at noon, what time will it show after 6 real hours?
You have 12 identical-looking balls, but one is either heavier or lighter. Can you identify the odd ball and determine whether it is heavier or lighter in only 3 balance-scale weighings?
A man has two coins totaling 30 cents. One of them is not a nickel. What are the coins?
There are 10 bags, each containing 10 coins. One bag contains coins weighing 9 grams, while the rest weigh 10 grams. How can you identify the different bag with one weighing?
A prisoner is told to choose one of two doors. One leads to freedom, the other to danger. Two guards stand nearby: one always lies and one always tells the truth. He can ask one question to one guard. What should he ask?
What comes next: 1, 2, 4, 7, 11, 16, 22, ___?
A father has 5 sons. Each son has a sister. How many children does the father have?
If 10 people can paint 10 rooms in 10 hours, how long would 20 people take to paint 20 rooms at the same rate?
You have 1000 bottles of juice. Exactly one contains poison. You have 10 test strips that show a positive result after 24 hours if exposed to poison. How can you identify the poisoned bottle in one round of testing?
A man has three daughters. Their ages multiply to 36 and add up to the number on his house. His friend knows the house number but still cannot determine their ages. The man then says, "My oldest daughter plays piano." Now his friend knows their ages. What are the daughters' ages?
You are in a room with two doors and two guards. One guard always lies, the other always tells the truth. What single question can you ask to find the safe door?
A lily pad doubles in size every day. If it covers the entire lake on day 48, on what day did it cover half the lake?
You have 25 horses and can race 5 at a time. What is the minimum number of races required to find the fastest horse?
If 3 people can complete 3 tasks in 3 hours, how many people are needed to complete 100 tasks in 100 hours?
A man has a square garden with a tree in each corner. He wants to plant 4 more trees so that there are 5 trees along each side. How can he do it?
You have 2 eggs and a 100-floor building. What is the minimum number of drops needed in the worst case to determine the highest floor from which an egg can be dropped without breaking?
A number has three digits. Its digits add to 15. The hundreds digit is twice the ones digit, and the tens digit is 3 more than the ones digit. What is the number?
There are 100 people in a line. Each wears either a red or blue hat. Everyone can see the hats in front of them but not their own. They must guess their own hat color, starting from the back. They can hear previous guesses. What strategy guarantees that at least 99 people guess correctly?
`;

  const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
  const quotes = lines(QUOTES).map((l) => {
    const m = l.match(/^"(.*)"\s*—\s*(.+)$/);
    return m ? { text: m[1], author: m[2] } : { text: l, author: '' };
  });
  const logic = lines(LOGIC);

  // Day number in the reader's own time zone, so it flips at their midnight.
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  // Step through each list in a mixed-up order (so you don't get a week of Oscar Wilde in a row).
  // The step size shares no factors with the list length, so every item comes up once before any repeats.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const pick = (len, step) => {
    while (gcd(step, len) !== 1) step += 1;
    return (day * step) % len;
  };
  const quote = quotes[pick(quotes.length, 37)];
  const questionNo = pick(logic.length, 41) + 1;
  const question = logic[questionNo - 1];

  window.FESSY_DAILY = { quote, question, questionNo, quotes, logic };

  const render = () => {
    document.querySelectorAll('[data-daily="quote"]').forEach((el) => {
      el.replaceChildren();
      const q = document.createElement('blockquote');
      q.className = 'daily-quote-text';
      q.textContent = `“${quote.text}”`;
      const by = document.createElement('cite');
      by.className = 'daily-quote-author';
      by.textContent = `— ${quote.author}`;
      el.append(q, by);
    });
    document.querySelectorAll('[data-daily="logic"]').forEach((el) => {
      el.replaceChildren();
      const no = document.createElement('span');
      no.className = 'daily-logic-no';
      no.textContent = `Puzzle No. ${questionNo}`;
      const p = document.createElement('p');
      p.className = 'daily-logic-text';
      p.textContent = question;
      el.append(no, p);
    });
    document.querySelectorAll('[data-daily="date"]').forEach((el) => {
      el.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
