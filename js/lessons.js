// The teaching text for each skill's guided lesson.
// idea: the big picture, in plain words. steps: the method, in order.
// trap: the most common way to go wrong, and how to avoid it.
// visual (optional): a picture for the big idea, for skills whose own lesson has none.
import { sideBySide, tilesFor, areaModel, chain, percentBar, ratioBar, roadDiagram, cycleWheel, divisorGrid, signGrid, fractionBar, numberLine, slots, valueTable, areaGrid } from './visuals.js';

export const LESSONS = {
  // ---------- Negativa ----------
  N1: {
    idea: 'Every number has a place on the number line. Numbers on the right are bigger than numbers on the left. That stays true for negative numbers, so −2 is bigger than −5, even though 5 looks bigger than 2.',
    steps: ['Picture both numbers on the number line.', 'The one further to the right is bigger.', 'Any positive number beats any negative number. Zero sits in the middle.'],
    trap: 'Don’t compare the digits only. −8 has a bigger digit than −3, but it is further left, so it is smaller.',
  },
  N2: {
    idea: 'Adding means moving along the number line. Adding a positive number moves you right. Adding a negative number moves you left. The answer is where you land.',
    steps: ['Start at the first number.', 'Look at the sign of the number you add: + means right, − means left.', 'Move that many steps and read where you land.'],
    trap: 'When the signs are different, the two numbers fight each other. Take the smaller size from the bigger size, and the answer gets the sign of the bigger one: −7 + 3 = −4.',
  },
  N3: {
    idea: 'Subtracting a positive number moves you left. Subtracting a negative number is the same as adding: two minus signs next to each other turn into a plus.',
    steps: ['Rewrite: change "− (−a)" into "+ a".', 'Now it is an adding problem. Move along the number line.', 'Check the sign of your answer by asking: did I end up left or right of 0?'],
    trap: '5 − (−3) is 8, not 2. Taking away a debt of 3 makes you 3 richer.',
  },
  N4: {
    idea: 'Multiply the sizes as usual, then decide the sign. One negative makes the answer negative. Two negatives cancel out and make it positive. A pattern shows why: 3 × (−1) = −3, 2 × (−1) = −2, … each step goes up by 1, so (−1) × (−1) = 1.',
    steps: ['Ignore the signs and multiply the sizes.', 'Count the negative signs.', 'Even number of negatives: positive. Odd number: negative.'],
    trap: 'Negative × negative is positive. It is easy to write −12 for (−3) × (−4) by habit. Count the signs every time.',
  },
  N5: {
    visual: () => signGrid('÷'),
    idea: 'Division is multiplication backwards, so it follows the same sign rule. Same signs give a positive answer. Different signs give a negative answer.',
    steps: ['Divide the sizes.', 'Compare the two signs.', 'Same signs: positive. Different signs: negative.'],
    trap: '(−20) ÷ (−4) is +5, not −5. Two negatives make a positive, in dividing too.',
  },
  N6: {
    visual: () => chain(['(−2)³', '(−2) × (−2) × (−2)', '4 × (−2)', '−8'], ['write it out', 'two negatives make +4', 'one more negative']),
    idea: 'A power is repeated multiplying, so the sign rule still decides the answer. (−2)² is two negatives: positive. (−2)³ is three negatives: negative. In longer problems, the order of operations tells you what to do first.',
    steps: ['Do brackets and powers first. Write out the multiplication if it helps.', 'Then × and ÷, left to right.', 'Then + and −, left to right.'],
    trap: '(−3)² is 9, but −3² means −(3²) = −9. The bracket decides whether the minus gets squared.',
  },
  // ---------- Symbolia ----------
  M0a: {
    idea: 'A letter is a box with a number hidden inside. A number written right next to a letter means multiply. So 4x means "4 lots of x": four boxes, each holding the same number.',
    steps: ['Find what number the letter stands for.', 'Rewrite 4x as 4 × (the number).', 'Multiply.'],
    trap: 'If x = 5, then 4x is 20. It is not 45 (gluing the digits) and not 9 (adding).',
  },
  M0b: {
    visual: () => chain(['6 × y × y', '6 · y · y', '6y²'], ['leave out the × sign', 'y · y = y², number first']),
    idea: 'Algebra has a shorthand. We leave out the × sign, put the number first, and write repeated letters as a power. It is the same maths, just quicker to write.',
    steps: ['Write the number first.', 'Then the letters, in alphabetical order.', 'If the same letter appears twice, use a power: x · x = x².'],
    trap: 'Write 6y, never y6. And x · x is x², not 2x.',
  },
  M0c: {
    visual: () => chain(['3 + 4 × 2', '3 + 8', '11'], ['× comes before +', 'now add']),
    idea: 'Everyone in the world agrees on one order for doing operations, so a problem has only one right answer. Brackets first, then powers, then × and ÷, then + and −.',
    steps: ['Brackets first.', 'Then powers.', 'Then × and ÷, working left to right.', 'Then + and −, working left to right.'],
    trap: '3 + 4 × 2 is 11, not 14. Multiplying comes before adding, even when the + is written first.',
  },
  M0d: {
    visual: () => chain(['3x² when x = 4', '3 × 4²', '3 × 16', '48'], ['put 4 in for x', 'square first: 4 × 4', 'then × 3']),
    idea: 'A power only belongs to what it touches. In 3x², only the x is squared. In (3x)², the whole bracket is squared. A number in front of a bracket multiplies everything inside it.',
    steps: ['Put the number in for the letter, inside brackets.', 'Do the power first, on just what it touches.', 'Then multiply by the number in front.'],
    trap: 'If x = 4, x² is 16, not 8. Squaring means times itself, not times 2.',
  },
  // ---------- Variablon ----------
  M1a: {
    idea: 'To substitute means to swap the letter for its number. Once every letter is a number, it is an ordinary calculation.',
    steps: ['Rewrite the expression with the number in place of the letter. Put back the × sign.', 'Use the order of operations.', 'Work it out.'],
    trap: 'When you put 4 into 3x, write 3 × 4. Don’t write 34.',
  },
  M1b: {
    visual: () => chain(['2x² when x = −3', '2 × (−3)²', '2 × 9', '18'], ['brackets round the −3', '(−3) × (−3) = +9', 'then × 2']),
    idea: 'Negative numbers go in with brackets around them. The brackets keep the minus sign attached, so the sign rules work properly.',
    steps: ['Swap each letter for its number, in brackets: x = −3 becomes (−3).', 'Do powers first: (−3)² = 9.', 'Then multiply and add, watching the signs.'],
    trap: 'With x = −3, x² is +9. Forgetting the brackets gives −9.',
  },
  M1c: {
    visual: () => chain(['2a + b when a = 3, b = 4', '2 × 3 + 4', '6 + 4', '10'], ['each letter gets its number', '× first', 'then +']),
    idea: 'When there are two letters, each one has its own number. Swap each letter separately, then calculate.',
    steps: ['Write down which number goes with which letter.', 'Swap them in, with × signs and brackets.', 'Work it out using the order of operations.'],
    trap: 'ab means a × b. If a = 3 and b = 4, ab is 12, not 34 and not 7.',
  },
  M1d: {
    idea: 'A rule like y = 2x + 1 is a machine: give it any x and it gives back a y. A table of values lists some inputs and their outputs side by side.',
    steps: ['Take one x from the table.', 'Put it into the rule and work out y.', 'Write it under that x, then do the next column.'],
    trap: 'Keep the same rule for every column. The rule does not change, only the x does.',
  },
  // ---------- Combinia ----------
  M2a: {
    idea: 'x + x + x is three x-boxes, which we write 3x. Adding terms with the same letter is just counting boxes. The letter tells you what kind of box; the number tells you how many.',
    steps: ['Check that the letters match.', 'Add or take away the numbers in front. A letter on its own means 1.', 'Keep the letter the same.'],
    trap: '3x + 2x is 5x, not 5x² and not 6x. Adding boxes does not change the kind of box.',
  },
  M2b: {
    idea: 'Like terms are the same kind of thing: same letter and same power. x² and 3x² are like terms. x and x² are not. You can collect like terms into one.',
    steps: ['Find terms with the same letter and power. Underline them in the same colour if it helps.', 'Add their numbers, keeping each term’s sign.', 'Write the answer with the biggest power first.'],
    trap: 'The sign in front belongs to the term behind it. In 5x − 2y + 3x − y, the −y counts as −1y.',
  },
  M2c: {
    idea: 'You can only combine things of the same kind. 3 apples + 2 apples = 5 apples, but 3 apples + 2 bananas stays as it is. Different letters or different powers are different kinds.',
    steps: ['Look at each term’s letter and power.', 'Same letter and power: combine.', 'Anything different stays separate.'],
    trap: '3x + 2y is not 5xy. There is no way to squash x’s and y’s together by adding.',
  },
  M2d: {
    visual: () => sideBySide('Adding: x + x = 2x', tilesFor('x + x'), 'Multiplying: x · x = x²', areaModel('x', [{ label: 'x', w: 80 }], ['x²']), { neutral: true }),
    idea: 'Adding and multiplying do different things to letters. Adding counts boxes: x + x = 2x. Multiplying makes a square: x · x = x². To multiply terms, multiply the numbers and multiply the letters.',
    steps: ['Adding? Add the numbers, keep the letter.', 'Multiplying? Multiply the numbers.', 'Then multiply the letters: x · x = x², x · y = xy.'],
    trap: '2x · 3x is 6x², not 5x and not 6x. Multiply the numbers, and the x’s make x².',
  },
  M2e: {
    visual: () => chain(['(4x + 2) − (x + 3)', '4x + 2 − x − 3', '3x − 1'], ['minus in front: flip every sign inside', 'collect like terms']),
    idea: 'A plus sign in front of a bracket changes nothing: drop the brackets. A minus sign in front of a bracket takes away everything inside, so every sign inside flips.',
    steps: ['Look at the sign in front of the bracket.', 'Plus: remove the brackets. Minus: remove them and flip every sign inside.', 'Collect like terms.'],
    trap: '(4x + 2) − (x + 3) is 3x − 1. Taking away the bracket takes away the 3 as well, not just the x.',
  },
  M2f: {
    idea: 'The number outside a bracket multiplies every term inside. Picture a rectangle: 3 tall, split into an x part and a 2 part. Its area is 3x + 6.',
    steps: ['Multiply the outside number by the first term.', 'Multiply it by the next term too, keeping the sign.', 'Write the terms out and collect any like terms.'],
    trap: '3(x + 2) is 3x + 6, not 3x + 2. The 3 reaches the 2 as well.',
  },
  M2g: {
    idea: 'Factoring is expanding backwards. Find the biggest number that divides every term, put it outside, and put what is left inside the bracket. To test whether two expressions are equal, put the same number into both.',
    steps: ['Find the biggest number that divides every term.', 'Write it outside a bracket.', 'Divide each term by it and write the results inside.', 'Check by expanding.'],
    trap: '6x + 9 = 3(2x + 3). Writing 1(6x + 9) or taking out a smaller number does not count as fully factored.',
  },
  // ---------- Machina ----------
  M3a: {
    idea: 'A function machine does a list of steps to whatever number goes in. Forwards, do each box in order. Backwards, start from the output and undo each box, last box first.',
    steps: ['Forwards: do the first box, then feed the answer into the next box.', 'Backwards: start at the output.', 'Undo the last box (undo + by −, undo × by ÷), then the one before.'],
    trap: 'Going backwards, undo the boxes in reverse order and with the opposite operation.',
  },
  M3b: {
    idea: 'A made-up operation like a ★ b = 2a + b is a recipe. The first number always goes where a is, and the second where b is. Then you follow the recipe.',
    steps: ['Write a = (first number) and b = (second number).', 'Copy the recipe and swap in the numbers, with brackets.', 'Work it out using the order of operations.'],
    trap: 'Order matters. 3 ★ 5 and 5 ★ 3 usually give different answers.',
  },
  M3c: {
    visual: () => chain(['a ★ b = 2a + b.   (2 ★ 3) ★ 1', '2 ★ 3 = 2 × 2 + 3 = 7', '7 ★ 1 = 2 × 7 + 1', '15'], ['bracket first', 'its answer becomes the new a', '']),
    idea: 'A bracket means "do this one first". In (2 ★ 3) ★ 1 you work out 2 ★ 3, and that answer becomes the new first number. If the unknown is inside the recipe, write the recipe as an equation and solve it.',
    steps: ['Do the bracket first.', 'Use that answer as a in the next part.', 'If a number is missing, write the recipe with x in its place, then solve.'],
    trap: 'After the bracket, the answer goes into the a spot, not the b spot.',
  },
  // ---------- Fractonia ----------
  M4a: {
    idea: 'A fraction stays the same size if you multiply (or divide) the top and the bottom by the same number. 3/4 of a pizza is the same as 6/8: the slices are just cut smaller.',
    steps: ['Find what the bottom was multiplied (or divided) by.', 'Do the same to the top.', 'To simplify, keep dividing by common factors until none are left.'],
    trap: 'Multiply, don’t add. 3/4 = 6/8, but adding 2 to both gives 5/6, which is a different size.',
  },
  M4b: {
    visual: () => fractionBar(1, 2) + fractionBar(1, 3) + fractionBar(3, 6) + fractionBar(2, 6) + fractionBar(5, 6),
    idea: 'You can only add fractions that are cut into the same size pieces. So first make the bottoms match, then add the tops. The bottom tells you the size of the pieces, so it stays.',
    steps: ['Find a bottom number both bottoms divide into.', 'Rewrite each fraction with that bottom.', 'Add (or take away) the tops. Keep the bottom.', 'Simplify.'],
    trap: '1/2 + 1/3 is 5/6, not 2/5. Never add the bottoms.',
  },
  M4c: {
    idea: 'A mixed number like 2 3/4 is wholes plus a part. An improper fraction like 11/4 says the same thing in one fraction: 11 quarters. Each whole is 4 quarters, so 2 wholes and 3 quarters is 8 + 3 = 11 quarters.',
    steps: ['Mixed to improper: whole × bottom, plus top. Keep the bottom.', 'Improper to mixed: divide top by bottom.', 'The answer is the whole number; the remainder goes over the same bottom.'],
    trap: 'In 2 3/4, multiply the 2 by the bottom (4), not by the top.',
  },
  M4d: {
    visual: () => chain(['2/3 ÷ 4/5', '2/3 × 5/4', '10/12', '5/6'], ['flip the second, change ÷ to ×', 'tops × tops, bottoms × bottoms', 'simplify: ÷ 2']),
    idea: 'Multiplying fractions is the easy one: tops times tops, bottoms times bottoms. Dividing asks "how many of these fit?", and the quick way is to flip the second fraction and multiply.',
    steps: ['Multiplying: multiply the tops, multiply the bottoms.', 'Dividing: flip the second fraction, change ÷ to ×, then multiply.', 'Simplify at the end.'],
    trap: 'Only flip the second fraction, and only when dividing.',
  },
  M4e: {
    visual: () => numberLine({ min: -6, max: 6, points: [{ v: -5, label: '−5', color: '#f08a24' }], jump: { from: 0, to: -5, label: '5 steps from 0' } }),
    idea: 'The absolute value |x| is the distance from 0, so it is never negative. The average of some numbers is their total shared out equally: add them up, then divide by how many there are.',
    steps: ['Absolute value: work out the inside first, then drop any minus sign.', 'Average: add all the numbers.', 'Divide by how many numbers there are.'],
    trap: 'For an average, adding is only half the job. Don’t forget to divide.',
  },
  // ---------- Balancia ----------
  M5a: {
    idea: 'An equation is a balance. Both sides weigh exactly the same. To find x, take things away from both sides (or divide both sides) until x is alone. Doing the same to both sides keeps it balanced.',
    steps: ['Look at what is being done to x.', 'Do the opposite to both sides: undo + with −, undo × with ÷.', 'Check: put your answer back in. Do both sides match?'],
    trap: 'Undo with the opposite operation. For x + 5 = 12, take 5 away; don’t add it.',
  },
  M5b: {
    idea: 'In 3x + 4 = 19, two things happened to x: it was multiplied by 3, then 4 was added. Undo them in reverse order, like taking off your shoes before your socks.',
    steps: ['Undo the + or − first (on both sides).', 'Then undo the × by dividing both sides.', 'Check your answer in the original equation.'],
    trap: 'Don’t divide first. Take the 4 off before you divide by 3.',
  },
  M5c: {
    idea: 'When x appears on both sides, move all the x terms to one side first. Take the smaller x term away from both sides. What is left is a two-step equation.',
    steps: ['Take the smaller x term away from both sides.', 'Undo the number on the x side.', 'Divide to find x, then check.'],
    trap: 'Taking 2x from 5x leaves 3x, not 7x. Taking away means subtract.',
  },
  M5d: {
    idea: 'In 4(x + 3) = 28, the whole bracket is multiplied by 4. Divide both sides by 4 first, and the bracket opens up into a one-step equation.',
    steps: ['Divide both sides by the number outside the bracket.', 'Now solve the simpler equation.', 'Check by putting your answer back in.'],
    trap: 'If you expand instead, the 4 multiplies the 3 too: 4x + 12, not 4x + 3.',
  },
  M5e: {
    visual: () => chain(['Joe has 3 more than Sam. Together: 25.', 'x = Sam, so Joe = x + 3', 'x + (x + 3) = 25', 'x = 11, so Joe has 14'], ['choose x', 'write the equation', 'solve, then answer the question']),
    idea: 'Word problems turn into equations once you decide what x is. The answer to the equation is x, but the question might ask for something else. Always finish by answering the actual question.',
    steps: ['Read the last sentence: what is it asking for?', 'Let x be one unknown, and write the other one using x.', 'Write an equation from the story and solve it.', 'Use x to answer the question that was asked, then check it against the story.'],
    trap: 'x is often not the answer. If x is Sam’s number and the question asks about Joe, work out Joe’s.',
  },
  // ---------- Powera ----------
  M6a: {
    visual: () => chain(['x² · x³', '(x · x) · (x · x · x)', 'x⁵'], ['write out the x’s', 'count them: 2 + 3 = 5']),
    idea: 'x⁵ is just shorthand for five x’s multiplied. Every exponent rule comes from counting the x’s. x² · x³ has 2 + 3 = 5 x’s. (x²)³ is three groups of 2 x’s: 6.',
    steps: ['Multiplying same base: add the powers.', 'Power of a power: multiply the powers.', 'Dividing same base: take away the powers.', 'Not sure? Write out the x’s and count.'],
    trap: 'x² · x³ is x⁵, not x⁶. Multiplying the terms adds the powers.',
  },
  M6b: {
    idea: 'Squaring a bracket means multiplying it by itself. (x + 3)² = (x + 3)(x + 3). A 2 × 2 area model shows all four pieces: x², 3x, 3x and 9.',
    steps: ['Write the bracket twice.', 'Fill the four boxes of the area model.', 'Add the pieces. The two middle pieces combine.'],
    trap: '(x + 3)² is not x² + 9. You would be missing the two middle pieces, 6x.',
  },
  M6c: {
    visual: () => chain(['53² − 47²', '(53 + 47)(53 − 47)', '100 × 6', '600'], ['a² − b² = (a + b)(a − b)', 'easy numbers', '']),
    idea: 'a² − b² always equals (a + b)(a − b). That turns hard squares into easy multiplying. Numbers next to a round number work the same way: 19 × 21 = 20² − 1.',
    steps: ['Spot the pattern: a square minus a square, or two numbers either side of a middle number.', 'Write it as (a + b)(a − b).', 'Multiply, which is usually easy.'],
    trap: '53² − 47² is not (53 − 47)². Use (a + b)(a − b).',
  },
  // ---------- Ratiopolis ----------
  M7a: {
    visual: () => percentBar(30, '30% = 3 tenths'),
    idea: 'Percent means "out of 100". 10% is a tenth, 50% is a half, 25% is a quarter. You can build any percent from easy pieces. When a price goes up or down, find the change first, then add or take it away.',
    steps: ['Find 10% (divide by 10) or another easy piece.', 'Build the percent you need from those pieces.', 'For a change, add or take away. For two changes, do them one after the other.'],
    trap: 'Up 10% then down 10% does not bring you back to the start. The second change is a percent of the new amount.',
  },
  M7b: {
    visual: () => ratioBar(2, 3, 30, ['Ava', 'Ben']),
    idea: 'A ratio like 2 : 3 means "for every 2 of these, 3 of those". To share an amount in a ratio, count the total parts, find one part, then build each share.',
    steps: ['Add the ratio numbers to get the number of parts.', 'Divide the amount by the number of parts: that is one part.', 'Multiply one part by each person’s number.'],
    trap: 'The shares are not equal halves. Each person gets their own number of parts.',
  },
  M7c: {
    visual: () => roadDiagram(36, 5, 7),
    idea: 'Distance = speed × time. Average speed is always total distance ÷ total time. When two things move toward each other, the gap shrinks by both speeds added. When one chases the other, it shrinks by the difference.',
    steps: ['Write down what you know: distances, speeds, times.', 'Use time = distance ÷ speed for each part.', 'Average speed = total distance ÷ total time.'],
    trap: 'Going at 30 then coming back at 60 does not average 45. The slow part takes longer, so the average is 40.',
  },
  // ---------- Primeon ----------
  M8a: {
    visual: () => divisorGrid(2, 3, 3, 2),
    idea: 'Every whole number is built from primes, like 72 = 2³ × 3². A divisor is built from some of those same primes: 0 to 3 twos and 0 to 2 threes. Counting the choices counts the divisors.',
    steps: ['Break the number into primes.', 'Add 1 to each power (you can also choose zero of that prime).', 'Multiply those numbers together.'],
    trap: 'Add 1 to each power before multiplying. 2³ × 3² has 4 × 3 = 12 divisors, not 3 × 2 = 6.',
  },
  M8b: {
    visual: () => chain(['12 = 2 × 2 × 3', '18 = 2 × 3 × 3', 'shared: 2 × 3', 'GCD = 6,  LCM = 2 × 2 × 3 × 3 = 36'], ['', 'take the primes both have', '']),
    idea: 'The GCD is the biggest number that divides both. The LCM is the smallest number that both divide into. Prime factors give both: the GCD uses the shared primes; the LCM uses everything either number needs.',
    steps: ['Break both numbers into primes.', 'GCD: multiply the primes they share.', 'LCM: start with the bigger number and multiply in whatever the other one still needs. Or use GCD × LCM = the two numbers multiplied.'],
    trap: 'The LCM of 4 and 6 is 12, not 24. Multiplying the two numbers gives a common multiple, but not always the smallest.',
  },
  M8c: {
    visual: () => cycleWheel(['2', '4', '8', '6'], ['repeats', 'every 4']),
    idea: 'Some things repeat in cycles. Days repeat every 7. The last digits of powers repeat too: 2, 4, 8, 6, 2, 4, 8, 6 … To jump far ahead, only the remainder matters.',
    steps: ['Find the length of the cycle.', 'Divide by the cycle length and keep the remainder.', 'Count that many places into the cycle. A remainder of 0 means the last one in the cycle.'],
    trap: 'A remainder of 0 means the end of the cycle, not the start.',
  },
  M8d: {
    visual: () => chain(['30! = 30 × 29 × … × 2 × 1', 'multiples of 5: 5, 10, 15, 20, 25, 30', '6 fives, plus 1 more from 25 = 5 × 5', '7 zeros'], ['every zero needs a 5', 'count them', '']),
    idea: 'A prime has exactly two divisors: 1 and itself. To test a number, try dividing by primes up to its square root. Zeros at the end of a big product come from 10s, and each 10 needs a 2 and a 5. Fives are rarer, so count the fives.',
    steps: ['Prime test: try 2, 3, 5, 7, 11, 13, … up to the square root.', 'Zeros in n!: count multiples of 5 up to n.', 'Then add one more for each multiple of 25 (and of 125).'],
    trap: '25 gives two fives (25 = 5 × 5). Remember the extra ones.',
  },
  // ---------- Countara ----------
  M9a: {
    idea: 'When you make one choice after another, draw a slot for each choice and write how many options fit in it. Multiply the slots. If one slot has a rule (like "must be even"), fill that fussy slot first.',
    steps: ['Draw one slot for each choice.', 'Fill the fussy slot first.', 'Fill the others, remembering what is already used up.', 'Multiply.'],
    trap: 'Multiply the slots, don’t add them. 3 shirts and 4 pants make 12 outfits, not 7.',
  },
  M9b: {
    visual: () => slots([{ label: '1st', count: 5 }, { label: '2nd', count: 4 }, { label: '3rd', count: 3 }, { label: '4th', count: 2 }, { label: '5th', count: 1 }]),
    idea: 'n things in a row can be arranged in n! ways (n × (n − 1) × … × 1). If two must be together, glue them into one block, then remember the block can flip. If they must be apart, count all the ways and take away the "together" ways.',
    steps: ['Count all arrangements with n!.', 'Together: glue into a block, count the arrangements, then × 2 for swapping inside.', 'Apart: all minus together.', 'Repeated letters: divide by the ways to shuffle each repeated letter.'],
    trap: 'The glued pair can swap. Don’t forget × 2.',
  },
  M9c: {
    idea: 'Probability = good outcomes ÷ all outcomes, when every outcome is equally likely. Two dice give 36 equally likely results. The sums are not equally likely: a 6 × 6 table shows how many ways each sum can happen.',
    steps: ['Count all the equally likely outcomes (36 for two dice).', 'Count the good ones. The table helps.', 'Write good ÷ all and simplify.'],
    trap: 'There are 11 possible sums, but the chance of each is not 1/11. A sum of 7 happens 6 ways; a sum of 2 only 1 way.',
  },
  // ---------- Geometra ----------
  M10a: {
    idea: 'A triangle is exactly half of a rectangle, so its area is base × height ÷ 2. A rhombus fits inside a rectangle made by its two diagonals, and fills exactly half of it.',
    steps: ['Find the base and the height (they meet at a right angle).', 'Multiply them.', 'Halve it.'],
    trap: 'Don’t forget to halve. base × height is the whole rectangle.',
  },
  M10b: {
    idea: 'In a right triangle, the squares on the two short sides add up to the square on the long side: a² + b² = c². A few whole-number triangles come up again and again: 3-4-5, 5-12-13, 8-15-17, 7-24-25, and their multiples.',
    steps: ['Find the long side (opposite the square corner).', 'Long side missing: add the squares, then take the square root.', 'Short side missing: subtract the squares, then take the square root.', 'Look out for a known triple.'],
    trap: 'Add the squares, not the sides. 3 + 4 is not 5, but 9 + 16 = 25.',
  },
  M10c: {
    idea: 'A cylinder is a stack of circles. Volume = circle area × height = π × r² × h. AMC answers often leave π as π. When every length grows by a scale factor k, areas grow by k² and volumes by k³.',
    steps: ['Find the radius (half the diameter).', 'Square it.', 'Multiply by the height. The answer is that number of π.', 'Scaling: area × k², volume × k³.'],
    trap: 'Use the radius, not the diameter. And r² means r × r, not r × 2.',
  },
  // ---------- Factoria ----------
  M11a: {
    visual: () => valueTable('y', [1, 2, 3, 4, 6, 12], [12, 6, 4, 3, 2, 1]),
    idea: 'If xy = 12 with whole numbers, x must divide 12. Each divisor of 12 gives exactly one y. So the number of ordered pairs equals the number of divisors.',
    steps: ['List the divisors of the number.', 'Each divisor x pairs with y = number ÷ x.', 'Ordered pairs: (2, 6) and (6, 2) both count.'],
    trap: 'Ordered means both orders count. Don’t halve the count.',
  },
  M11b: {
    visual: () => areaGrid(['x', '3'], ['y', '2'], [['xy', '3y'], ['2x', '6']]),
    idea: 'xy + 2x + 3y does not factor, but adding 2 × 3 = 6 makes it (x + 3)(y + 2). Add the same number to the other side, and you get two brackets multiplied to a known number. Then list factor pairs.',
    steps: ['Find a and b in xy + ax + by.', 'Add a × b to both sides.', 'Factor the left side as (x + b)(y + a).', 'List factor pairs of the right side, keeping x and y positive.'],
    trap: 'Add a × b, not a + b. And add it to both sides.',
  },
  M11c: {
    visual: () => chain(['x + y = 10', 'x − y = 4', 'add them: 2x = 14', 'x = 7, y = 3'], ['', 'the y’s cancel', 'halve, then use x + y']),
    idea: 'If you know x + y and x − y, adding the two equations gets rid of y. And x² − y² = (x + y)(x − y), so knowing x² − y² and x + y gives you x − y.',
    steps: ['Find x + y and x − y.', 'Add them: that is 2x. Halve it.', 'Find y from x + y.', 'Check both of the original facts.'],
    trap: 'Adding the equations gives 2x, not x. Remember to halve.',
  },
};
