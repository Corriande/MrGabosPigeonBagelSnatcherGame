/*
######################
POTENTIAL IMPROVMENTS
######################
- Adding lines to the surfaces of buildings for windows
- Add more bagels over time
- Game elements : timer, challenge, damage? rat?
- Day and night cycle; PoinLight()
- clouds

*/





let font;

function preload() {
  font = loadFont('https://cdnjs.cloudflare.com/ajax/libs/topcoat/0.8.0/font/SourceCodePro-Regular.otf');
}


// city details

let stories = [];
let facades = [];
let bagels = [];

let bagelScore = 0;

const rows = 20;
const cols = 20;
const grid_space = 100;
const build_width = 100;

const max_height = 500;

const num_buildings = rows * cols;

const interval = grid_space + build_width;
const city_width = cols * interval;
const city_depth = rows * interval;

const center_x = city_width / 2;
const center_z = city_depth / 2;


class Pigeon {
  constructor(x = 0, y = 0, z = 0) {
    
    this.pos = createVector(x, y, z);
    this.vel = createVector(0, 0, 0);
    this.acc = createVector(0, 0, 0);

    this.s = 0.5; //scaleww

    // Approximate collision size of the pigeon.
    this.radius = 40;

    // How strongly the pigeon bounces off buildings.
    this.bounce = 0.8;
    
    this.attraction = 0.004;
    this.drag = 0.99;
  }

  display() {
    
    const yaw = atan2(this.vel.x, this.vel.z);
    const pitch = atan2(
      this.vel.y,
      sqrt(this.vel.x * this.vel.x + this.vel.z * this.vel.z)
    );
    
    let s = this.s;
    
    push();

    translate(this.pos.x, this.pos.y, this.pos.z);

    rotateY(radians(-90));
    rotateX(-pitch);
    rotateY(yaw);

    lights();
    noStroke();

    // body
    fill(100);
    ellipsoid(75 * s, 50 * s, 50 * s);

    // wings
    fill(200);
    ellipsoid(75 * s, 15 * s, 100 * s);

    // head
    translate(50 * s, -50 * s, 0);
    sphere(35 * s);

    // eyes
    fill(0);
    translate(0, 0, 25 * s);
    sphere(12 * s);

    translate(0, 0, -50 * s);
    sphere(12 * s);

    // beak
    translate(40 * s, 0, 25 * s);
    fill(255, 255, 0);
    rotateZ(radians(-90));
    cone(10 * s, 20 * s);

    pop();          
  }

  fly() {
    let force = p5.Vector.sub(target, this.pos);
    
    force.mult(this.attraction);
    
    this.acc = force; 
    
    this.vel.add(this.acc);
    
    this.vel.mult(this.drag);
    
    this.pos.add(this.vel);

    checkBuildingCollisions(this);
  }
}


class Bagel {
  constructor(x, y, z) {
    this.pos = createVector(x, y, z);

    this.majorRadius = 22;
    this.tubeRadius = 8;

    this.pickupRadius = 55;
    this.collected = false;

    this.spin = random(TWO_PI);
  }

  display() {
    if (this.collected) return;

    push();

    translate(this.pos.x, this.pos.y, this.pos.z);

    // Lay the torus flat on the ground.
    rotateX(HALF_PI);

    // Gentle rotation for visibility.
    rotateZ(this.spin + frameCount * 0.02);

    noStroke();

    // toasted bagel color
    fill(190, 120, 45);
    torus(this.majorRadius, this.tubeRadius, 24, 12);

    pop();
  }

  checkPickup(pigeon) {
    if (this.collected) return;

    let d = p5.Vector.dist(this.pos, pigeon.pos);

    if (d < this.pickupRadius + pigeon.radius) {
      this.collected = true;
      bagelScore++;
    }
  }
}


let birb;
let target;

let target_z = 0;
let target_x = 0;

// camera smoothing values
let camX = 0;
let camZ = 700;
let camY = -500;

let lookX = 0;
let lookY = 0;


function updateTarget() {
  
  // Mouse controls the local offset from the target_x / target_z center.
  const x = (mouseX - width / 2) + target_x;
  const y = mouseY - height / 2;
  const z = target_z;
  
  return createVector(x, y, z);
}


function updateCamera() {
  
  let desiredCamX = target_x;
  let desiredCamZ = target_z + 700;

  let diveAmount = constrain(birb.pos.y, 0, 500);

  let desiredCamY = map(diveAmount, 0, 500, -500, -1000);
  let desiredLookY = map(diveAmount, 0, 500, 0, 300);

  let desiredLookX = target_x;

  camX = lerp(camX, desiredCamX, 0.05);
  camZ = lerp(camZ, desiredCamZ, 0.05);
  camY = lerp(camY, desiredCamY, 0.05);

  lookX = lerp(lookX, desiredLookX, 0.05);
  lookY = lerp(lookY, desiredLookY, 0.05);

  camera(
    camX, camY, camZ,
    lookX, lookY, target_z,
    0, 1, 0
  );
}


function checkBuildingCollisions(pigeon) {
  
  let i = 0;

  for (let z = 0; z < city_depth; z += interval) {
    for (let x = 0; x < city_width; x += interval) {

      let h = stories[i];

      let buildingCenterX = x - center_x;
      let buildingCenterY = 100 + max_height - h / 2;
      let buildingCenterZ = z - center_z;

      let halfW = build_width / 2;
      let halfH = h / 2;
      let halfD = build_width / 2;

      let minX = buildingCenterX - halfW - pigeon.radius;
      let maxX = buildingCenterX + halfW + pigeon.radius;

      let minY = buildingCenterY - halfH - pigeon.radius;
      let maxY = buildingCenterY + halfH + pigeon.radius;

      let minZ = buildingCenterZ - halfD - pigeon.radius;
      let maxZ = buildingCenterZ + halfD + pigeon.radius;

      let insideX = pigeon.pos.x > minX && pigeon.pos.x < maxX;
      let insideY = pigeon.pos.y > minY && pigeon.pos.y < maxY;
      let insideZ = pigeon.pos.z > minZ && pigeon.pos.z < maxZ;

      if (insideX && insideY && insideZ) {

        let pushLeft = pigeon.pos.x - minX;
        let pushRight = maxX - pigeon.pos.x;

        let pushTop = pigeon.pos.y - minY;
        let pushBottom = maxY - pigeon.pos.y;

        let pushFront = pigeon.pos.z - minZ;
        let pushBack = maxZ - pigeon.pos.z;

        let minPush = min(
          pushLeft,
          pushRight,
          pushTop,
          pushBottom,
          pushFront,
          pushBack
        );

        if (minPush === pushLeft) {
          pigeon.pos.x = minX;
          pigeon.vel.x *= -pigeon.bounce;
        } 
        else if (minPush === pushRight) {
          pigeon.pos.x = maxX;
          pigeon.vel.x *= -pigeon.bounce;
        } 
        else if (minPush === pushTop) {
          pigeon.pos.y = minY;
          pigeon.vel.y *= -pigeon.bounce;
        } 
        else if (minPush === pushBottom) {
          pigeon.pos.y = maxY;
          pigeon.vel.y *= -pigeon.bounce;
        } 
        else if (minPush === pushFront) {
          pigeon.pos.z = minZ;
          pigeon.vel.z *= -pigeon.bounce;
        } 
        else if (minPush === pushBack) {
          pigeon.pos.z = maxZ;
          pigeon.vel.z *= -pigeon.bounce;
        }

        pigeon.vel.mult(0.95);

        return;
      }

      i++;
    }
  }
}


function spawnBagels() {
  bagels = [];

  // The buildings are placed every interval.
  // Since interval = build_width + grid_space,
  // the open spaces between buildings are centered halfway between building centers.
  for (let z = 0; z < city_depth - interval; z += interval) {
    for (let x = 0; x < city_width - interval; x += interval) {

      let worldX = x + interval / 2 - center_x;
      let worldZ = z + interval / 2 - center_z;

      // Ground plane is drawn at y = 100 + max_height.
      // Use a slightly raised y value so bagels sit visibly above it.
      let worldY = 100 + max_height - 18;

      // Randomly decide whether this open space gets a bagel.
      if (random() < 0.35) {
        bagels.push(new Bagel(worldX, worldY, worldZ));
      }
    }
  }
}


function drawBagels() {
  for (let bagel of bagels) {
    bagel.display();
  }
}


function checkBagelPickups() {
  for (let bagel of bagels) {
    bagel.checkPickup(birb);
  }
}


function drawHUD() {
  // Reset camera and transforms so the HUD sticks to the screen.
  push();
  resetMatrix();

  // Draw in screen coordinates.
  translate(-width / 2 + target_x, -height / 3, target_z);

  // Score text
  fill(0);
  noStroke();
  textSize(32);
  textAlign(LEFT, TOP);
  text("Bagels: " + bagelScore, 80, 28);

  pop();

  // 3D bagel icon in top-left corner.
  push();
  resetMatrix();

  translate(-width / 2 + 42 + target_x, -height / 3 + 45,  target_z);

  rotateY(frameCount * 0.03);

  noStroke();
  fill(190, 120, 45);
  torus(18, 7, 24, 12);

  pop();
}


function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  
  textFont(font);
  
  birb = new Pigeon(0, 0, 0);
  target = createVector(0, 0, 0);
  
  facade_colors = [
    color(173, 215, 246),
    color(135, 191, 255),
    color(63, 142, 252),
    color(38, 103, 255),
    color(59, 40, 204) 
  ];
  
  for (let i = 0; i < num_buildings; i++) {
    stories.push(random(100, max_height));
    facades.push(facade_colors[floor(random(5))]);
  }

  spawnBagels();
}


function draw() {
  background(207, 250, 248);
  
  if (keyIsDown(87)) target_z -= 5; // W key
  if (keyIsDown(83)) target_z += 5; // S key
  if (keyIsDown(65)) target_x -= 5; // A key
  if (keyIsDown(68)) target_x += 5; // D key
  
  target = updateTarget();

  birb.fly();

  checkBagelPickups();

  updateCamera();

  draw_city();

  drawBagels();

  birb.display();

  push();
  translate(target.x, target.y, target.z);
  fill(0, 0, 255);
  sphere(10);
  pop();

  drawHUD();
}


function draw_city() {
  
  push();
  translate(-center_x, 100, -center_z);
  
  fill(100);
  
  lights();
  
  let i = 0;
  
  for (let z = 0; z < city_depth; z += interval) {
    for (let x = 0; x < city_width; x += interval) {
      push();
      translate(x, max_height - stories[i] / 2, z);
      fill(facades[i]);
      box(build_width, stories[i], build_width);
      pop();
      i++;
    }
  }
  
  translate(-build_width, max_height, -build_width);
  rotateX(HALF_PI);
  fill(100);
  rect(0, 0, city_width, city_depth);

  pop();
}