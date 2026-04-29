// =============================================
//   Parking Master Pro - Fixed Version
// =============================================

(function() {
    "use strict";

    var canvas = document.getElementById('gameCanvas');
    var ctx = canvas.getContext('2d');

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // ===== GAME STATE =====
    var gameState = 'menu';
    var money = 1000;
    var selectedCar = 0;
    var ownedCars = [0];
    var completedMissions = [];
    var missionStartTime = 0;
    var missionActive = false;
    var currentMission = null;
    var damage = 0;
    var maxDamage = 100;
    var parkingAccuracy = 0;
    var cameraMode = 0;

    // Load saved data
    try {
        var savedMoney = localStorage.getItem('pm_money');
        var savedCar = localStorage.getItem('pm_car');
        var savedOwned = localStorage.getItem('pm_owned');
        var savedCompleted = localStorage.getItem('pm_completed');

        if (savedMoney !== null) money = parseInt(savedMoney);
        if (savedCar !== null) selectedCar = parseInt(savedCar);
        if (savedOwned !== null) ownedCars = JSON.parse(savedOwned);
        if (savedCompleted !== null) completedMissions = JSON.parse(savedCompleted);
    } catch(e) {
        console.log('No saved data');
    }

    // ===== CARS =====
    var CARS = [
        { id:0, name:'سيارة تعليم', emoji:'🚗', price:0, color:'#4FC3F7', speed:3, handling:8, size:1, width:30, height:55, accel:0.08, maxSpeed:3, turnSpeed:0.035, friction:0.97 },
        { id:1, name:'سيدان', emoji:'🚙', price:2000, color:'#66BB6A', speed:5, handling:7, size:2, width:32, height:60, accel:0.1, maxSpeed:4, turnSpeed:0.032, friction:0.97 },
        { id:2, name:'رياضية', emoji:'🏎️', price:5000, color:'#EF5350', speed:9, handling:6, size:1, width:28, height:52, accel:0.15, maxSpeed:6, turnSpeed:0.028, friction:0.98 },
        { id:3, name:'SUV', emoji:'🚕', price:4000, color:'#FFA726', speed:4, handling:5, size:3, width:36, height:65, accel:0.07, maxSpeed:3.5, turnSpeed:0.025, friction:0.96 },
        { id:4, name:'شاحنة', emoji:'🛻', price:6000, color:'#8D6E63', speed:3, handling:4, size:4, width:38, height:75, accel:0.06, maxSpeed:3, turnSpeed:0.022, friction:0.95 },
        { id:5, name:'فاخرة', emoji:'🚘', price:8000, color:'#1A237E', speed:7, handling:7, size:2, width:33, height:62, accel:0.12, maxSpeed:5, turnSpeed:0.03, friction:0.97 },
        { id:6, name:'كلاسيك', emoji:'🚗', price:10000, color:'#880E4F', speed:4, handling:6, size:2, width:34, height:63, accel:0.09, maxSpeed:3.5, turnSpeed:0.03, friction:0.96 },
        { id:7, name:'سوبر كار', emoji:'🏎️', price:15000, color:'#FF6F00', speed:10, handling:5, size:1, width:30, height:55, accel:0.18, maxSpeed:8, turnSpeed:0.026, friction:0.98 },
        { id:8, name:'ليموزين', emoji:'🚐', price:20000, color:'#212121', speed:3, handling:3, size:5, width:34, height:90, accel:0.05, maxSpeed:2.5, turnSpeed:0.018, friction:0.95 },
        { id:9, name:'باص', emoji:'🚌', price:25000, color:'#F9A825', speed:2, handling:2, size:5, width:40, height:95, accel:0.04, maxSpeed:2, turnSpeed:0.015, friction:0.94 }
    ];

    // ===== MISSIONS =====
    var MISSIONS = [
        { id:1, name:'ركن سهل', desc:'موقف واسع', icon:'P', difficulty:1, baseReward:200, parkWidth:55, parkHeight:80, obstacles:2, timeLimit:60 },
        { id:2, name:'السوبرماركت', desc:'بين سيارتين', icon:'S', difficulty:1, baseReward:300, parkWidth:50, parkHeight:75, obstacles:4, timeLimit:60 },
        { id:3, name:'شارع ضيق', desc:'مساحة محدودة', icon:'N', difficulty:2, baseReward:400, parkWidth:45, parkHeight:70, obstacles:5, timeLimit:50 },
        { id:4, name:'ركن موازي', desc:'ركن جانبي', icon:'=', difficulty:2, baseReward:500, parkWidth:75, parkHeight:48, obstacles:6, timeLimit:55 },
        { id:5, name:'المول', desc:'مزدحم جدا', icon:'M', difficulty:3, baseReward:600, parkWidth:44, parkHeight:68, obstacles:8, timeLimit:50 },
        { id:6, name:'المدينة', desc:'حركة كثيفة', icon:'C', difficulty:3, baseReward:700, parkWidth:42, parkHeight:65, obstacles:10, timeLimit:45 },
        { id:7, name:'المستشفى', desc:'دقة وسرعة', icon:'+', difficulty:4, baseReward:800, parkWidth:40, parkHeight:62, obstacles:8, timeLimit:40 },
        { id:8, name:'المطار', desc:'موقف ضيق', icon:'A', difficulty:4, baseReward:1000, parkWidth:40, parkHeight:60, obstacles:12, timeLimit:45 },
        { id:9, name:'حي قديم', desc:'شوارع ملتوية', icon:'O', difficulty:5, baseReward:1200, parkWidth:38, parkHeight:60, obstacles:14, timeLimit:40 },
        { id:10, name:'تحدي الماستر', desc:'الاصعب', icon:'T', difficulty:5, baseReward:2000, parkWidth:36, parkHeight:58, obstacles:16, timeLimit:35 }
    ];

    // ===== PLAYER =====
    var playerCar = { x:0, y:0, angle:0, speed:0, width:30, height:55, accel:0.08, maxSpeed:3, turnSpeed:0.035, friction:0.97, color:'#4FC3F7' };
    var input = { gas:false, brake:false, reverse:false, left:false, right:false, handbrake:false };
    var parkingSpot = { x:0, y:0, width:50, height:75, angle:0 };
    var obstacles = [];
    var worldWidth = 1500;
    var worldHeight = 1500;
    var cam = { x:0, y:0, shakeX:0, shakeY:0 };

    // ===== SAVE =====
    function saveGame() {
        try {
            localStorage.setItem('pm_money', money);
            localStorage.setItem('pm_car', selectedCar);
            localStorage.setItem('pm_owned', JSON.stringify(ownedCars));
            localStorage.setItem('pm_completed', JSON.stringify(completedMissions));
        } catch(e) {}
    }

    // ===== ROUNDED RECT HELPER =====
    function drawRoundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r);
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h);
        ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.lineTo(x, y + r);
        ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
    }

    // ===== GENERATE LEVEL =====
    function generateLevel(mission) {
        var car = CARS[selectedCar];
        playerCar = {
            x: 200, y: worldHeight - 200,
            angle: -Math.PI / 2,
            speed: 0,
            width: car.width, height: car.height,
            accel: car.accel, maxSpeed: car.maxSpeed,
            turnSpeed: car.turnSpeed, friction: car.friction,
            color: car.color
        };

        parkingSpot = {
            x: worldWidth / 2 + (Math.random() - 0.5) * 400,
            y: worldHeight / 2 + (Math.random() - 0.5) * 400,
            width: mission.parkWidth,
            height: mission.parkHeight,
            angle: Math.floor(Math.random() * 4) * Math.PI / 2
        };

        obstacles = [];
        var obstColors = ['#455A64','#37474F','#546E7A','#78909C','#607D8B'];

        for (var i = 0; i < mission.obstacles; i++) {
            var ox, oy, tries = 0;
            do {
                ox = 100 + Math.random() * (worldWidth - 200);
                oy = 100 + Math.random() * (worldHeight - 200);
                tries++;
            } while (tries < 30 && (
                (Math.abs(ox - parkingSpot.x) < 100 && Math.abs(oy - parkingSpot.y) < 100) ||
                (Math.abs(ox - playerCar.x) < 120 && Math.abs(oy - playerCar.y) < 120)
            ));

            obstacles.push({
                x: ox, y: oy,
                width: 28 + Math.random() * 12,
                height: 50 + Math.random() * 20,
                angle: Math.random() * Math.PI * 2,
                color: obstColors[Math.floor(Math.random() * obstColors.length)],
                type: Math.random() > 0.2 ? 'car' : 'barrier'
            });
        }

        // Walls
        var wt = 30;
        obstacles.push({ x:worldWidth/2, y:wt/2, width:worldWidth, height:wt, angle:0, color:'#333', type:'wall' });
        obstacles.push({ x:worldWidth/2, y:worldHeight-wt/2, width:worldWidth, height:wt, angle:0, color:'#333', type:'wall' });
        obstacles.push({ x:wt/2, y:worldHeight/2, width:wt, height:worldHeight, angle:0, color:'#333', type:'wall' });
        obstacles.push({ x:worldWidth-wt/2, y:worldHeight/2, width:wt, height:worldHeight, angle:0, color:'#333', type:'wall' });

        damage = 0;
        missionStartTime = Date.now();
        missionActive = true;
    }

    // ===== COLLISION =====
    function getCorners(cx, cy, w, h, a) {
        var hw = w/2, hh = h/2;
        var c = Math.cos(a), s = Math.sin(a);
        return [
            { x: cx + (-hw*c - (-hh)*s), y: cy + (-hw*s + (-hh)*c) },
            { x: cx + (hw*c - (-hh)*s), y: cy + (hw*s + (-hh)*c) },
            { x: cx + (hw*c - hh*s), y: cy + (hw*s + hh*c) },
            { x: cx + (-hw*c - hh*s), y: cy + (-hw*s + hh*c) }
        ];
    }

    function checkSAT(cornersA, cornersB) {
        var polys = [cornersA, cornersB];
        for (var p = 0; p < 2; p++) {
            var poly = polys[p];
            for (var i = 0; i < poly.length; i++) {
                var j = (i + 1) % poly.length;
                var ax = -(poly[j].y - poly[i].y);
                var ay = poly[j].x - poly[i].x;

                var minA = 1e9, maxA = -1e9, minB = 1e9, maxB = -1e9;

                for (var k = 0; k < cornersA.length; k++) {
                    var proj = cornersA[k].x * ax + cornersA[k].y * ay;
                    if (proj < minA) minA = proj;
                    if (proj > maxA) maxA = proj;
                }
                for (var k = 0; k < cornersB.length; k++) {
                    var proj = cornersB[k].x * ax + cornersB[k].y * ay;
                    if (proj < minB) minB = proj;
                    if (proj > maxB) maxB = proj;
                }

                if (maxA < minB || maxB < minA) return false;
            }
        }
        return true;
    }

    // ===== UPDATE CAR =====
    function updateCar() {
        if (!missionActive) return;

        var car = playerCar;

        if (input.gas) car.speed += car.accel;
        if (input.brake) {
            car.speed -= car.accel * (car.speed > 0 ? 2 : 0.5);
        }
        if (input.reverse) car.speed -= car.accel * 0.7;
        if (input.handbrake) car.speed *= 0.9;

        car.speed = Math.max(-car.maxSpeed * 0.5, Math.min(car.maxSpeed, car.speed));

        if (!input.gas && !input.brake && !input.reverse) {
            car.speed *= car.friction;
        }

        if (Math.abs(car.speed) < 0.01) car.speed = 0;

        if (Math.abs(car.speed) > 0.1) {
            var sf = car.turnSpeed * (car.speed > 0 ? 1 : -1);
            sf *= Math.max(0.3, 1 - Math.abs(car.speed) / (car.maxSpeed * 2));
            if (input.left) car.angle -= sf;
            if (input.right) car.angle += sf;
        }

        var dx = Math.sin(car.angle) * car.speed;
        var dy = -Math.cos(car.angle) * car.speed;
        var nx = car.x + dx;
        var ny = car.y + dy;

        var collided = false;
        var cc = getCorners(nx, ny, car.width, car.height, car.angle);

        for (var i = 0; i < obstacles.length; i++) {
            var obs = obstacles[i];
            var oc = getCorners(obs.x, obs.y, obs.width, obs.height, obs.angle);
            if (checkSAT(cc, oc)) {
                collided = true;
                var force = Math.abs(car.speed) * 5;
                damage += force;
                car.speed *= -0.3;
                cam.shakeX = (Math.random() - 0.5) * force * 2;
                cam.shakeY = (Math.random() - 0.5) * force * 2;
                break;
            }
        }

        if (!collided) {
            car.x = nx;
            car.y = ny;
        }

        if (damage >= maxDamage) {
            failMission('تم تدمير السيارة');
        }

        checkParking();

        if (missionActive && currentMission) {
            var elapsed = (Date.now() - missionStartTime) / 1000;
            var remaining = currentMission.timeLimit - elapsed;
            if (remaining <= 0) {
                failMission('انتهى الوقت');
            }
            updateTimerDisplay(remaining);
        }
    }

    function normalizeAngle(a) {
        while (a > Math.PI) a -= Math.PI * 2;
        while (a < -Math.PI) a += Math.PI * 2;
        return a;
    }

    function checkParking() {
        var car = playerCar;
        var dx = car.x - parkingSpot.x;
        var dy = car.y - parkingSpot.y;
        var dist = Math.sqrt(dx * dx + dy * dy);

        updateDistanceDisplay(dist);

        if (dist < 15 && Math.abs(car.speed) < 0.1) {
            var ad = Math.abs(normalizeAngle(car.angle - parkingSpot.angle));
            var angleOk = ad < 0.3 || Math.abs(ad - Math.PI) < 0.3;

            if (angleOk) {
                var posAcc = Math.max(0, 100 - dist * 5);
                var angAcc = Math.max(0, 100 - Math.min(ad, Math.abs(ad - Math.PI)) * 100);
                parkingAccuracy = (posAcc + angAcc) / 2;

                if (parkingAccuracy > 50) {
                    completeMission();
                }
            }
        }
    }

    // ===== CAMERA =====
    function updateCamera() {
        var tx, ty;
        if (cameraMode === 0) {
            tx = playerCar.x + Math.sin(playerCar.angle) * 100 - canvas.width / 2;
            ty = playerCar.y - Math.cos(playerCar.angle) * 100 - canvas.height / 2;
        } else if (cameraMode === 1) {
            tx = playerCar.x - canvas.width / 2;
            ty = playerCar.y - canvas.height / 2;
        } else {
            tx = playerCar.x - Math.sin(playerCar.angle) * 80 - canvas.width / 2;
            ty = playerCar.y + Math.cos(playerCar.angle) * 80 - canvas.height / 2;
        }

        cam.x += (tx - cam.x) * 0.1;
        cam.y += (ty - cam.y) * 0.1;

        if (cam.shakeX) { cam.x += cam.shakeX; cam.shakeX *= 0.8; if (Math.abs(cam.shakeX) < 0.1) cam.shakeX = 0; }
        if (cam.shakeY) { cam.y += cam.shakeY; cam.shakeY *= 0.8; if (Math.abs(cam.shakeY) < 0.1) cam.shakeY = 0; }
    }

    // ===== DRAW =====
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#2C2C2C';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.translate(-cam.x, -cam.y);

        // Ground
        ctx.fillStyle = '#3a3a3a';
        ctx.fillRect(0, 0, worldWidth, worldHeight);

        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        for (var gx = 0; gx < worldWidth; gx += 100) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, worldHeight); ctx.stroke();
        }
        for (var gy = 0; gy < worldHeight; gy += 100) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(worldWidth, gy); ctx.stroke();
        }

        // Lane markings
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 2;
        ctx.setLineDash([15, 12]);
        for (var lx = 200; lx < worldWidth; lx += 200) {
            ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, worldHeight); ctx.stroke();
        }
        for (var ly = 200; ly < worldHeight; ly += 200) {
            ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(worldWidth, ly); ctx.stroke();
        }
        ctx.setLineDash([]);

        // Parking spot
        drawParkingSpot();

        // Obstacles
        for (var i = 0; i < obstacles.length; i++) {
            drawObstacle(obstacles[i]);
        }

        // Player car
        drawPlayerCar();

        // Arrow to parking
        drawArrow();

        ctx.restore();
    }

    function drawParkingSpot() {
        var p = parkingSpot;
        var dist = Math.sqrt((playerCar.x - p.x) * (playerCar.x - p.x) + (playerCar.y - p.y) * (playerCar.y - p.y));
        var close = dist < 100;
        var pulse = Math.sin(Date.now() * 0.005) * 0.3 + 0.7;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        ctx.fillStyle = close ? 'rgba(0,230,118,' + (0.12 * pulse) + ')' : 'rgba(79,195,247,' + (0.08 * pulse) + ')';
        ctx.fillRect(-p.width/2, -p.height/2, p.width, p.height);

        ctx.strokeStyle = close ? 'rgba(0,230,118,' + (0.8 * pulse) + ')' : 'rgba(79,195,247,' + (0.5 * pulse) + ')';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.strokeRect(-p.width/2, -p.height/2, p.width, p.height);
        ctx.setLineDash([]);

        // Corners
        var corners = [[-p.width/2,-p.height/2],[p.width/2,-p.height/2],[-p.width/2,p.height/2],[p.width/2,p.height/2]];
        ctx.fillStyle = close ? '#00E676' : '#4FC3F7';
        for (var i = 0; i < corners.length; i++) {
            ctx.beginPath();
            ctx.arc(corners[i][0], corners[i][1], 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // P label
        ctx.fillStyle = 'rgba(255,255,255,' + (0.3 * pulse) + ')';
        ctx.font = 'bold 22px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', 0, 0);

        ctx.restore();
    }

    function drawObstacle(obs) {
        ctx.save();
        ctx.translate(obs.x, obs.y);
        ctx.rotate(obs.angle);

        if (obs.type === 'car') {
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            drawRoundRect(-obs.width/2 + 3, -obs.height/2 + 3, obs.width, obs.height, 5);
            ctx.fill();

            // Body
            ctx.fillStyle = obs.color;
            drawRoundRect(-obs.width/2, -obs.height/2, obs.width, obs.height, 5);
            ctx.fill();

            // Windshield
            ctx.fillStyle = 'rgba(100,200,255,0.35)';
            ctx.fillRect(-obs.width/2 + 4, -obs.height/2 + 7, obs.width - 8, 11);

            // Rear window
            ctx.fillStyle = 'rgba(100,200,255,0.25)';
            ctx.fillRect(-obs.width/2 + 5, obs.height/2 - 16, obs.width - 10, 9);

            // Headlights
            ctx.fillStyle = 'rgba(255,255,200,0.5)';
            ctx.beginPath();
            ctx.arc(-obs.width/2 + 6, -obs.height/2 + 4, 3, 0, Math.PI * 2);
            ctx.arc(obs.width/2 - 6, -obs.height/2 + 4, 3, 0, Math.PI * 2);
            ctx.fill();

            // Taillights
            ctx.fillStyle = 'rgba(255,50,50,0.5)';
            ctx.beginPath();
            ctx.arc(-obs.width/2 + 6, obs.height/2 - 4, 2, 0, Math.PI * 2);
            ctx.arc(obs.width/2 - 6, obs.height/2 - 4, 2, 0, Math.PI * 2);
            ctx.fill();

        } else if (obs.type === 'barrier') {
            ctx.fillStyle = '#FF6D00';
            ctx.fillRect(-obs.width/2, -obs.height/2, obs.width, obs.height);
            ctx.fillStyle = '#FFF';
            for (var s = -obs.height/2; s < obs.height/2; s += 14) {
                ctx.fillRect(-obs.width/2, s, obs.width, 6);
            }
        } else {
            ctx.fillStyle = '#444';
            ctx.fillRect(-obs.width/2, -obs.height/2, obs.width, obs.height);
        }

        ctx.restore();
    }

    function drawPlayerCar() {
        var car = playerCar;

        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.rotate(car.angle);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        drawRoundRect(-car.width/2 + 4, -car.height/2 + 4, car.width, car.height, 7);
        ctx.fill();

        // Body
        ctx.fillStyle = car.color;
        drawRoundRect(-car.width/2, -car.height/2, car.width, car.height, 7);
        ctx.fill();

        // Roof
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(-car.width/2 + 5, -car.height/2 + 14, car.width - 10, car.height - 32);

        // Windshield
        ctx.fillStyle = 'rgba(100,200,255,0.45)';
        ctx.fillRect(-car.width/2 + 4, -car.height/2 + 5, car.width - 8, 13);

        // Rear window
        ctx.fillStyle = 'rgba(100,200,255,0.35)';
        ctx.fillRect(-car.width/2 + 5, car.height/2 - 17, car.width - 10, 11);

        // Headlights
        ctx.fillStyle = '#FFFFAA';
        ctx.beginPath();
        ctx.arc(-car.width/2 + 5, -car.height/2 + 3, 3.5, 0, Math.PI * 2);
        ctx.arc(car.width/2 - 5, -car.height/2 + 3, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Light beams
        if (car.speed > 0.3) {
            ctx.fillStyle = 'rgba(255,255,200,0.04)';
            ctx.beginPath();
            ctx.moveTo(-car.width/2, -car.height/2);
            ctx.lineTo(-car.width/2 - 15, -car.height/2 - 70);
            ctx.lineTo(car.width/2 + 15, -car.height/2 - 70);
            ctx.lineTo(car.width/2, -car.height/2);
            ctx.fill();
        }

        // Taillights
        ctx.fillStyle = input.brake ? '#FF0000' : 'rgba(255,50,50,0.4)';
        ctx.beginPath();
        ctx.arc(-car.width/2 + 5, car.height/2 - 3, 3, 0, Math.PI * 2);
        ctx.arc(car.width/2 - 5, car.height/2 - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        // Reverse light
        if (input.reverse || car.speed < -0.1) {
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.arc(-car.width/2 + 10, car.height/2 - 3, 2, 0, Math.PI * 2);
            ctx.arc(car.width/2 - 10, car.height/2 - 3, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Side mirrors
        ctx.fillStyle = car.color;
        ctx.fillRect(-car.width/2 - 4, -car.height/2 + 16, 4, 5);
        ctx.fillRect(car.width/2, -car.height/2 + 16, 4, 5);

        // Wheels
        ctx.fillStyle = '#111';
        var wa = 0;
        if (input.left) wa = -0.35;
        if (input.right) wa = 0.35;

        // Front wheels (steered)
        ctx.save();
        ctx.translate(-car.width/2 + 2, -car.height/2 + 11);
        ctx.rotate(wa);
        ctx.fillRect(-3, -4, 5, 8);
        ctx.restore();

        ctx.save();
        ctx.translate(car.width/2 - 2, -car.height/2 + 11);
        ctx.rotate(wa);
        ctx.fillRect(-2, -4, 5, 8);
        ctx.restore();

        // Rear wheels
        ctx.fillRect(-car.width/2, car.height/2 - 15, 5, 9);
        ctx.fillRect(car.width/2 - 5, car.height/2 - 15, 5, 9);

        ctx.restore();
    }

    function drawArrow() {
        var dx = parkingSpot.x - playerCar.x;
        var dy = parkingSpot.y - playerCar.y;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 120) {
            var angle = Math.atan2(dy, dx);
            var r = 70;
            var ax = playerCar.x + Math.cos(angle) * r;
            var ay = playerCar.y + Math.sin(angle) * r;
            var pulse = Math.sin(Date.now() * 0.005) * 0.3 + 0.7;

            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(angle + Math.PI / 2);

            ctx.fillStyle = 'rgba(79,195,247,' + (0.5 * pulse) + ')';
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(8, 4);
            ctx.lineTo(-8, 4);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }
    }

    // ===== MISSION FLOW =====
    function doStartMission(mission) {
        currentMission = mission;
        generateLevel(mission);
        gameState = 'playing';

        document.getElementById('start-screen').classList.add('hidden');
        document.getElementById('mission-screen').classList.add('hidden');
        document.getElementById('garage-screen').classList.add('hidden');
        document.getElementById('result-screen').classList.add('hidden');
        document.getElementById('fail-screen').classList.add('hidden');

        document.getElementById('mission-hint').classList.remove('hidden');
        document.getElementById('distance-indicator').classList.remove('hidden');
        document.getElementById('mission-text').textContent = mission.desc;

        updateMoneyDisplay();
    }

    function completeMission() {
        if (!missionActive) return;
        missionActive = false;

        var elapsed = (Date.now() - missionStartTime) / 1000;
        var timeBonus = Math.max(0, currentMission.timeLimit - elapsed);
        var damageBonus = Math.max(0, 100 - damage);
        var accuracy = parkingAccuracy;

        var stars = 1;
        if (accuracy > 70 && damageBonus > 50) stars = 2;
        if (accuracy > 85 && damageBonus > 80 && timeBonus > currentMission.timeLimit * 0.3) stars = 3;

        var reward = Math.floor(
            currentMission.baseReward *
            (1 + timeBonus / currentMission.timeLimit) *
            (damageBonus / 100) *
            (stars / 2)
        );
        reward = Math.max(50, reward);

        money += reward;
        if (completedMissions.indexOf(currentMission.id) === -1) {
            completedMissions.push(currentMission.id);
        }
        saveGame();

        // Show result
        var starsText = '';
        for (var i = 0; i < 3; i++) starsText += i < stars ? '★ ' : '☆ ';

        document.getElementById('result-stars').textContent = starsText;
        document.getElementById('result-title').textContent = stars === 3 ? 'ممتاز!' : stars === 2 ? 'احسنت!' : 'جيد';
        document.getElementById('result-details').innerHTML =
            'الوقت: ' + Math.floor(elapsed) + ' ثانية<br>' +
            'دقة الركن: ' + Math.floor(accuracy) + '%<br>' +
            'حالة السيارة: ' + Math.floor(damageBonus) + '%<br>' +
            'النجوم: ' + stars + '/3';
        document.getElementById('result-reward').textContent = '+$' + reward;
        document.getElementById('result-screen').classList.remove('hidden');
        gameState = 'result';
    }

    function failMission(reason) {
        if (!missionActive) return;
        missionActive = false;

        document.getElementById('fail-screen').classList.remove('hidden');
        document.getElementById('fail-reason').textContent = reason;
        gameState = 'fail';
    }

    // ===== UI =====
    function updateMoneyDisplay() {
        document.getElementById('money-value').textContent = '$' + money;
        var gm = document.getElementById('garage-money');
        if (gm) gm.textContent = '$' + money;
    }

    function updateTimerDisplay(remaining) {
        if (remaining < 0) remaining = 0;
        var m = Math.floor(remaining / 60).toString();
        var s = Math.floor(remaining % 60).toString();
        if (m.length < 2) m = '0' + m;
        if (s.length < 2) s = '0' + s;
        document.getElementById('timer-value').textContent = m + ':' + s;
    }

    function updateSpeedDisplay() {
        var kmh = Math.abs(Math.floor(playerCar.speed * 20));
        document.getElementById('speed-number').textContent = kmh;

        var gear = 'N';
        if (playerCar.speed > 0.1) gear = 'D';
        else if (playerCar.speed < -0.1) gear = 'R';
        else if (input.handbrake) gear = 'P';
        document.getElementById('gear-indicator').textContent = gear;
    }

    function updateDamageDisplay() {
        var pct = Math.max(0, (maxDamage - damage) / maxDamage * 100);
        var bar = document.getElementById('damage-bar');
        bar.style.width = pct + '%';
        if (pct > 60) bar.style.background = 'linear-gradient(90deg,#00E676,#8BC34A)';
        else if (pct > 30) bar.style.background = 'linear-gradient(90deg,#FFD740,#FFA000)';
        else bar.style.background = 'linear-gradient(90deg,#FF5252,#D32F2F)';
    }

    function updateDistanceDisplay(dist) {
        document.getElementById('distance-value').textContent = Math.floor(dist) + 'm';
        var angle = Math.atan2(parkingSpot.y - playerCar.y, parkingSpot.x - playerCar.x);
        var rel = angle - playerCar.angle;
        document.getElementById('distance-arrow').style.transform = 'rotate(' + rel + 'rad)';
        document.getElementById('distance-value').style.color = dist < 30 ? '#00E676' : '#4FC3F7';
    }

    // ===== GARAGE =====
    function showGarage() {
        document.getElementById('start-screen').classList.add('hidden');
        document.getElementById('garage-screen').classList.remove('hidden');
        gameState = 'garage';
        updateMoneyDisplay();
        renderCarsGrid();
    }

    function renderCarsGrid() {
        var grid = document.getElementById('cars-grid');
        var html = '';

        for (var i = 0; i < CARS.length; i++) {
            var car = CARS[i];
            var owned = ownedCars.indexOf(car.id) !== -1;
            var sel = selectedCar === car.id;
            var canBuy = money >= car.price;

            var cardClass = 'car-card';
            if (owned) cardClass += ' owned';
            if (sel) cardClass += ' selected';
            if (!owned && !canBuy) cardClass += ' locked';

            html += '<div class="' + cardClass + '">';
            html += '<span class="car-preview">' + car.emoji + '</span>';
            html += '<div class="car-name">' + car.name + '</div>';
            html += '<div class="car-stats">';
            html += '<div class="car-stat">سرعة<div class="car-stat-bar"><div class="car-stat-fill" style="width:' + (car.speed * 10) + '%;background:#4FC3F7"></div></div></div>';
            html += '<div class="car-stat">تحكم<div class="car-stat-bar"><div class="car-stat-fill" style="width:' + (car.handling * 10) + '%;background:#00E676"></div></div></div>';
            html += '<div class="car-stat">حجم<div class="car-stat-bar"><div class="car-stat-fill" style="width:' + (car.size * 20) + '%;background:#FF6D00"></div></div></div>';
            html += '</div>';

            if (owned) {
                if (sel) {
                    html += '<button class="car-btn selected-btn" disabled>مختارة</button>';
                } else {
                    html += '<button class="car-btn select-btn" data-select="' + car.id + '">اختيار</button>';
                }
            } else {
                html += '<div class="car-price">' + (car.price > 0 ? '$' + car.price : 'مجاني') + '</div>';
                html += '<button class="car-btn buy-btn" data-buy="' + car.id + '"' + (!canBuy ? ' disabled' : '') + '>' + (canBuy ? 'شراء' : 'غير كافي') + '</button>';
            }

            html += '</div>';
        }

        grid.innerHTML = html;

        // Attach events
        var buyBtns = grid.querySelectorAll('[data-buy]');
        for (var b = 0; b < buyBtns.length; b++) {
            buyBtns[b].addEventListener('click', function() {
                var id = parseInt(this.getAttribute('data-buy'));
                buyCar(id);
            });
        }

        var selBtns = grid.querySelectorAll('[data-select]');
        for (var s = 0; s < selBtns.length; s++) {
            selBtns[s].addEventListener('click', function() {
                var id = parseInt(this.getAttribute('data-select'));
                selectCarFn(id);
            });
        }
    }

    function buyCar(id) {
        var car = null;
        for (var i = 0; i < CARS.length; i++) {
            if (CARS[i].id === id) { car = CARS[i]; break; }
        }
        if (!car || money < car.price || ownedCars.indexOf(id) !== -1) return;

        money -= car.price;
        ownedCars.push(id);
        selectedCar = id;
        saveGame();
        updateMoneyDisplay();
        renderCarsGrid();
    }

    function selectCarFn(id) {
        if (ownedCars.indexOf(id) === -1) return;
        selectedCar = id;
        saveGame();
        renderCarsGrid();
    }

    // ===== MISSIONS SCREEN =====
    function showMissions() {
        document.getElementById('start-screen').classList.add('hidden');
        document.getElementById('garage-screen').classList.add('hidden');
        document.getElementById('mission-screen').classList.remove('hidden');
        gameState = 'missions';

        var list = document.getElementById('missions-list');
        var html = '';

        for (var i = 0; i < MISSIONS.length; i++) {
            var m = MISSIONS[i];
            var done = completedMissions.indexOf(m.id) !== -1;
            var diff = '';
            for (var d = 0; d < m.difficulty; d++) diff += '★';

            html += '<div class="mission-card' + (done ? ' completed' : '') + '" data-mission="' + i + '">';
            html += '<span class="mission-icon" style="font-weight:900;font-size:24px;color:#4FC3F7;background:rgba(79,195,247,0.15);width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;">' + m.icon + '</span>';
            html += '<div class="mission-info">';
            html += '<div class="mission-name">' + m.name + (done ? ' ✓' : '') + '</div>';
            html += '<div class="mission-desc">' + m.desc + '</div>';
            html += '<div class="mission-meta">';
            html += '<span class="mission-reward">$' + m.baseReward + '+</span>';
            html += '<span class="mission-diff">صعوبة: ' + diff + '</span>';
            html += '</div></div></div>';
        }

        list.innerHTML = html;

        // Attach click events
        var cards = list.querySelectorAll('.mission-card');
        for (var c = 0; c < cards.length; c++) {
            cards[c].addEventListener('click', function() {
                var idx = parseInt(this.getAttribute('data-mission'));
                doStartMission(MISSIONS[idx]);
            });
        }
    }

    // ===== INPUT =====
    function addTouch(id, key) {
        var el = document.getElementById(id);
        if (!el) return;

        el.addEventListener('touchstart', function(e) {
            e.preventDefault();
            input[key] = true;
            this.classList.add('pressed');
        }, { passive: false });

        el.addEventListener('touchend', function() {
            input[key] = false;
            this.classList.remove('pressed');
        });

        el.addEventListener('touchcancel', function() {
            input[key] = false;
            this.classList.remove('pressed');
        });

        // Mouse support
        el.addEventListener('mousedown', function(e) {
            e.preventDefault();
            input[key] = true;
            this.classList.add('pressed');
        });

        el.addEventListener('mouseup', function() {
            input[key] = false;
            this.classList.remove('pressed');
        });

        el.addEventListener('mouseleave', function() {
            input[key] = false;
            this.classList.remove('pressed');
        });
    }

    addTouch('gas-btn', 'gas');
    addTouch('brake-btn', 'brake');
    addTouch('reverse-btn', 'reverse');
    addTouch('steer-left', 'left');
    addTouch('steer-right', 'right');
    addTouch('handbrake-btn', 'handbrake');

    document.getElementById('camera-btn').addEventListener('click', function() {
        cameraMode = (cameraMode + 1) % 3;
    });

    // Keyboard
    document.addEventListener('keydown', function(e) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = true;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = true;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
        if (e.code === 'KeyR') input.reverse = true;
        if (e.code === 'Space') input.handbrake = true;
        if (e.code === 'KeyC') cameraMode = (cameraMode + 1) % 3;
    });

    document.addEventListener('keyup', function(e) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
        if (e.code === 'KeyR') input.reverse = false;
        if (e.code === 'Space') input.handbrake = false;
    });

    // ===== MENU BUTTONS =====
    document.getElementById('play-btn').addEventListener('click', function() {
        showMissions();
    });

    document.getElementById('garage-btn').addEventListener('click', function() {
        showGarage();
    });

    document.getElementById('garage-back').addEventListener('click', function() {
        document.getElementById('garage-screen').classList.add('hidden');
        document.getElementById('start-screen').classList.remove('hidden');
        gameState = 'menu';
    });

    document.getElementById('mission-back').addEventListener('click', function() {
        document.getElementById('mission-screen').classList.add('hidden');
        document.getElementById('start-screen').classList.remove('hidden');
        gameState = 'menu';
    });

    document.getElementById('result-next').addEventListener('click', function() {
        document.getElementById('result-screen').classList.add('hidden');
        document.getElementById('mission-hint').classList.add('hidden');
        document.getElementById('distance-indicator').classList.add('hidden');
        showMissions();
    });

    document.getElementById('result-menu').addEventListener('click', function() {
        document.getElementById('result-screen').classList.add('hidden');
        document.getElementById('mission-hint').classList.add('hidden');
        document.getElementById('distance-indicator').classList.add('hidden');
        document.getElementById('start-screen').classList.remove('hidden');
        gameState = 'menu';
    });

    document.getElementById('fail-retry').addEventListener('click', function() {
        document.getElementById('fail-screen').classList.add('hidden');
        if (currentMission) doStartMission(currentMission);
    });

    document.getElementById('fail-menu').addEventListener('click', function() {
        document.getElementById('fail-screen').classList.add('hidden');
        document.getElementById('mission-hint').classList.add('hidden');
        document.getElementById('distance-indicator').classList.add('hidden');
        document.getElementById('start-screen').classList.remove('hidden');
        gameState = 'menu';
    });

    // ===== RESIZE =====
    window.addEventListener('resize', function() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });

    // ===== GAME LOOP =====
    function gameLoop() {
        if (gameState === 'playing') {
            updateCar();
            updateCamera();
            draw();
            updateSpeedDisplay();
            updateDamageDisplay();
        }
        requestAnimationFrame(gameLoop);
    }

    updateMoneyDisplay();
    gameLoop();

})();