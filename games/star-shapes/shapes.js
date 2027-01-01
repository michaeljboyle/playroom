// Every constellation, easiest first. Stars are joined in the order listed, so the count is the top number.
// dots: "x,y x,y ..."   open: don't join the last star to the first   also: extra lines [from, to] once finished
// art: drawn on top when the shape is finished (E is a dark outline, D is a dark dot)
self.SHAPES = (() => {
  const E = 'fill="none" stroke="#22223a" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"';
  const D = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#22223a"/>`;
  const smile = (x, y, w = 6) => `<path ${E} d="M${x - w} ${y}Q${x} ${y + w} ${x + w} ${y}"/>`;
  const face = (x, y, w = 8) => D(x - w, y) + D(x + w, y) + smile(x, y + 5, w * .8);
  const box = (x, y, w, h, c = '#dff3ff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}" stroke="#22223a" stroke-width="2"/>`;
  const ring = (x, y, r, c = '#dff3ff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#22223a" stroke-width="2.500"/>`;
  const wheel = (x, y, r) => ring(x, y, r, '#55556e') + ring(x, y, r / 3, '#fff');
  return [
    { id: 'star', name: 'Star', color: '#ffd21a', dots: '50,7 77,90 6,39 94,39 23,90', art: face(50, 48) },
    { id: 'house', name: 'House', color: '#ff8f5a', dots: '18,92 18,46 50,10 82,46 82,92', art: box(41, 64, 18, 27, '#7a4a2b') + box(42, 38, 16, 14) },
    { id: 'cassiopeia', name: 'Cassiopeia', color: '#f48fd0', open: true, dots: '4,26 26,72 49,42 73,76 96,24' },
    { id: 'ice-cream', name: 'Ice cream', color: '#f48fd0', dots: '18,42 26,16 50,5 74,16 82,42 50,96', art: `<path d="M20 42H80L50 94Z" fill="#e0a545"/><path ${E} d="M18 42H82M34 44L58 80M66 44L42 80"/>` },
    { id: 'crown', name: 'Crown', color: '#ffd21a', dots: '14,86 6,26 30,54 50,12 70,54 94,26 86,86', art: ring(50, 70, 5, '#e5261f') + ring(29, 72, 4, '#1f62e0') + ring(71, 72, 4, '#1f62e0') },
    { id: 'big-dipper', name: 'Big Dipper', color: '#6ec6ff', open: true, also: [[7, 4]], dots: '4,20 24,28 42,38 58,50 64,78 94,80 98,48' },
    { id: 'sailboat', name: 'Sailboat', color: '#6ec6ff', dots: '22,92 5,68 42,68 42,7 82,54 57,68 95,68 78,92', art: `<path ${E} d="M42 68H57"/>` + ring(34, 80, 4) + ring(50, 80, 4) + ring(66, 80, 4) },
    { id: 'fish', name: 'Fish', color: '#ff8f5a', dots: '4,50 24,26 52,24 74,42 96,22 96,78 74,58 52,76 24,74', art: D(24, 44, 3.5) + `<path ${E} d="M42 36Q52 50 42 64"/>` },
    { id: 'heart', name: 'Heart', color: '#f4646c', dots: '50,92 26,70 8,48 8,25 27,10 50,27 73,10 92,25 92,48 74,70', art: face(50, 46, 11) },
    { id: 'moon', name: 'Moon', color: '#ffe98a', dots: '62,5 34,12 14,33 9,60 27,84 56,95 86,81 61,73 45,54 46,28', art: D(25, 50) + D(37, 54) + smile(29, 61, 5) },
    { id: 'tree', name: 'Tree', color: '#4fbf5a', dots: '50,4 74,38 61,38 90,76 61,76 61,95 39,95 39,76 10,76 39,38 26,38', art: ring(50, 28, 3, '#ffd21a') + ring(42, 52, 3, '#e5261f') + ring(58, 58, 3, '#6ec6ff') + ring(36, 68, 3, '#ffd21a') + ring(72, 69, 3, '#e5261f') },
    { id: 'cat', name: 'Cat', color: '#ffb35c', dots: '12,6 34,23 50,20 66,23 88,6 94,42 88,67 71,86 50,94 29,86 12,67 6,42', art: D(34, 50, 4) + D(66, 50, 4) + `<path d="M45 60H55L50 66Z" fill="#22223a"/><path ${E} d="M50 66Q44 76 37 70M50 66Q56 76 63 70M8 58L24 62M8 72L24 69M92 58L76 62M92 72L76 69"/>` },
    { id: 'duck', name: 'Duck', color: '#ffd21a', dots: '3,35 21,17 41,7 59,20 56,42 76,49 97,35 93,67 74,88 42,92 18,77 22,57 21,41', art: D(37, 24, 3.5) + `<path ${E} d="M48 62Q62 78 78 62"/>` },
    { id: 'rocket', name: 'Rocket', color: '#f4f4fa', dots: '50,3 65,22 70,48 91,72 91,92 68,79 61,86 50,98 39,86 32,79 9,92 9,72 30,48 35,22', art: `<path d="M50 3L65 22 66 28H34L35 22Z" fill="#e5261f"/><path d="M70 48L91 72V92L68 79ZM30 48L9 72V92L32 79Z" fill="#e5261f"/><path d="M61 86L50 98 39 86Z" fill="#ff8419"/>` + ring(50, 46, 9) },
    { id: 'whale', name: 'Whale', color: '#6ea0ff', dots: '4,58 14,38 34,27 56,33 72,50 84,40 71,21 87,24 98,8 99,39 93,62 78,80 56,90 32,88 13,77', art: D(24, 56, 3.5) + `<path ${E} d="M10 68Q24 76 38 66"/>` },
    { id: 'car', name: 'Car', color: '#f4646c', dots: '3,73 3,51 21,45 34,25 64,25 78,45 97,51 97,73 86,74 80,88 66,88 60,74 40,74 34,88 20,88 14,74', art: `<path d="M30 44L38 31H48V44ZM53 31H62L70 44H53Z" fill="#dff3ff" stroke="#22223a" stroke-width="2"/>` + wheel(27, 78, 9) + wheel(73, 78, 9) + ring(92, 59, 3, '#ffd21a') },
    { id: 'ufo', name: 'UFO', color: '#7ed957', dots: '33,38 37,19 50,7 63,19 67,38 85,44 98,58 85,71 69,75 76,93 58,80 42,80 24,93 31,75 15,71 2,58 15,44', art: `<path d="M33 38L37 19 50 7 63 19 67 38Z" fill="#dff3ff"/><path ${E} d="M33 38H67"/>` + face(50, 24, 6) + ring(25, 58, 4, '#ffd21a') + ring(50, 60, 4, '#ffd21a') + ring(75, 58, 4, '#ffd21a') },
    { id: 'butterfly', name: 'Butterfly', color: '#b98cff', dots: '50,30 64,13 84,5 97,23 90,43 71,51 89,64 86,85 66,93 50,72 34,93 14,85 11,64 29,51 10,43 3,23 16,5 36,13', art: `<path ${E} stroke-width="5" d="M50 32V70M50 32L44 20M50 32L56 20"/>` + ring(78, 25, 7, '#ffd21a') + ring(22, 25, 7, '#ffd21a') + ring(74, 75, 5, '#f48fd0') + ring(26, 75, 5, '#f48fd0') },
    { id: 'plane', name: 'Plane', color: '#dfe9f5', dots: '50,2 59,16 60,35 79,47 98,59 98,72 60,61 58,78 74,88 74,99 50,92 26,99 26,88 42,78 40,61 2,72 2,59 21,47 40,35 41,16', art: `<path d="M44 16Q50 8 56 16L55 22H45Z" fill="#6ec6ff" stroke="#22223a" stroke-width="2"/><path ${E} d="M50 32V80"/>` + D(50, 28, 2) },
    { id: 'robot', name: 'Robot', color: '#9fb4c8', dots: '33,17 44,15 50,3 56,15 67,17 67,34 85,38 97,58 86,67 75,54 74,73 71,96 56,96 50,80 44,96 29,96 26,73 25,54 14,67 3,58 15,38 33,34', art: box(38, 46, 24, 16, '#ffd21a') + D(43, 24, 3) + D(57, 24, 3) + `<path ${E} d="M43 32H57"/>` + ring(45, 54, 3, '#e5261f') + ring(55, 54, 3, '#2fa84a') },
    { id: 'castle', name: 'Castle', color: '#b8b8cc', dots: '4,95 4,54 4,12 15,12 15,24 26,24 26,12 37,12 37,42 50,31 63,42 63,12 74,12 74,24 85,24 85,12 96,12 96,54 96,95 63,95 63,74 50,63 37,74 37,95', art: `<path d="M37 95V74L50 63 63 74V95Z" fill="#7a4a2b" stroke="#22223a" stroke-width="2"/>` + box(15, 46, 10, 15) + box(75, 46, 10, 15) },
    { id: 'dinosaur', name: 'Dinosaur', color: '#7ed957', dots: '3,26 7,11 22,4 34,13 36,29 41,43 54,37 70,32 86,36 99,48 112,59 128,62 115,72 99,72 94,84 94,98 79,98 77,83 63,82 61,98 46,98 44,82 32,70 24,55 20,41 17,30', art: D(19, 15, 2.6) + `<path ${E} d="M6 22Q14 25 20 21"/>` + ring(62, 52, 5, '#4fa83a') + ring(80, 54, 6, '#4fa83a') + ring(48, 60, 4, '#4fa83a') },
    { id: 'octopus', name: 'Octopus', color: '#f48fd0', dots: '26,44 22,26 33,10 50,4 67,10 78,26 74,44 88,41 98,52 99,67 87,64 76,60 89,80 78,90 65,70 69,98 56,97 50,78 44,97 31,98 35,70 22,90 11,80 24,60 13,64 1,67 2,52 12,41', art: face(50, 30, 10) },
    { id: 'train', name: 'Train', color: '#4fbf5a', dots: '3,93 14,77 14,52 25,39 25,24 17,11 43,11 37,24 37,39 52,39 52,26 66,26 66,39 81,39 81,20 73,8 100,4 127,8 119,20 119,45 119,68 134,76 122,84 109,95 93,94 84,80 75,94 59,94 50,80 41,94', art: box(90, 24, 20, 18) + face(26, 58, 6) + `<path ${E} d="M14 76H119M81 39V76"/>` + wheel(34, 86, 8) + wheel(67, 86, 8) + wheel(101, 85, 10) },
  ].map(s => ({ ...s, dots: s.dots.split(' ').map(p => p.split(',').map(Number)) }));
})();
