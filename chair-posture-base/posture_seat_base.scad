// =====================================================================
//  Smart Posture Seat Base  -  قاعدة كرسي ذكية لقياس وضعية الجلوس
//  4 x 50kg half-bridge load cells (34x34 mm) + 4 x HX711 + ESP32/Arduino
//
//  القاعدة مقسومة لـ 4 قطع سفلية + 4 قطع علوية (كل وحدة 200x200 مم)
//  عشان تنطبع على طابعة سريرها 220x220.
//
//  اختار القطعة من المتغير part ثم Render (F6) و Export STL.
// =====================================================================

part = "assembly"; // [assembly, exploded, bottom_tile, top_tile, box, lid, cup_only, presser_only]

/* ---------------- Seat size ---------------- */
T        = 200;    // tile size -> seat = 2T x 2T (400 x 400 mm)
base_t   = 3;      // bottom plate thickness
top_t    = 4;      // top plate thickness
wall     = 3;      // wall / seam-rib thickness
rib_w    = 2.4;    // internal rib thickness
skirt_t  = 2.4;    // top skirt thickness
clr      = 1.0;    // side clearance between top skirt and bottom wall
Tb       = T - skirt_t - clr;   // bottom tile size

/* ---------------- Load cell (50kg half-bridge) ---------------- */
lc_w       = 34.6;  // pocket size (cell is 34 x 34)
lc_h       = 8;     // total cell height incl. center boss
lc_pocket  = 4;     // pocket depth
relief_d   = 24;    // free space under the cell centre so the beam can bend
relief_h   = 4;
cup_w      = 46;
cup_h      = 10;
lc_inset   = 32;    // cell centre distance from the outer edges
cx = Tb - lc_inset;
cy = Tb - lc_inset;

/* ---------------- Heights (Z) ---------------- */
z_cup_top  = base_t + cup_h;                 // 13
z_cell_top = z_cup_top - lc_pocket + lc_h;   // 17
z_top_u    = 37;    // underside of the top plate
tip_gap    = 4;     // nominal set-screw protrusion below the boss
z_boss_bot = z_cell_top + tip_gap;           // 21
boss_d     = 16;
rib_b      = 10;    // bottom ribs height (above base)
rib_t      = 20;    // top ribs depth (below top plate)
outer_h    = 16;    // bottom outer wall height (above base)
skirt_bot  = 15;    // top skirt lower edge
stop_gap   = 1.5;   // overload stops: max travel before plastic takes the load

/* ---------------- Fasteners ---------------- */
m4        = 4.4;
m3        = 3.4;
m3_tap    = 2.8;    // self-tapping M3 into plastic
nut4_af   = 7.3;
nut4_h    = 3.5;
bot_seam_holes = [50, 150];
top_seam_holes = [25, 75, 125, 175];
wire_notches   = [25, 75, 125, 175];
top_grid       = [50, 100, 150];
box_holes      = [T/2 - 40, T/2 + 40];
cable_x        = T/2 + 15;     // cable pass (centre) on the outer walls

/* ---------------- Electronics box ---------------- */
bx_L   = 125;   // inner length (along the seat edge)
bx_W   = 80;    // inner width
bx_H   = 32;    // inner height
bx_w   = 2.4;   // wall
bx_fl  = 2.4;   // floor
bx_gap = 6;     // gap between the seat skirt and the box
pcb_dx = 86;    // PCB standoff spacing (90x70 perfboard)
pcb_dy = 66;
standoff_h = 5;

$fn = 48;
eps = 0.01;

// ---------------------------------------------------------------------
//  BOTTOM TILE  (print 4x)
// ---------------------------------------------------------------------
stops = [[cx, cy - 40], [cx - 40, cy - 40]];

module bottom_tile() {
    difference() {
        union() {
            cube([Tb, Tb, base_t]);
            // seam walls (bolted to the neighbour tile)
            cube([wall, Tb, base_t + rib_b]);
            cube([Tb, wall, base_t + rib_b]);
            // outer walls
            translate([Tb - wall, 0, 0]) cube([wall, Tb, base_t + outer_h]);
            translate([0, Tb - wall, 0]) cube([Tb, wall, base_t + outer_h]);
            // internal ribs
            translate([T/2 - rib_w/2, 0, 0]) cube([rib_w, Tb, base_t + rib_b]);
            translate([0, T/2 - rib_w/2, 0]) cube([Tb, rib_w, base_t + rib_b]);
            // load-cell cup
            translate([cx - cup_w/2, cy - cup_w/2, 0]) cube([cup_w, cup_w, z_cup_top]);
            // overload stops
            for (p = stops) translate([p[0], p[1], 0]) {
                cylinder(d = 12, h = z_top_u - stop_gap);
                cylinder(d1 = 20, d2 = 12, h = 6);
            }
        }
        // load-cell pocket
        translate([cx - lc_w/2, cy - lc_w/2, z_cup_top - lc_pocket])
            cube([lc_w, lc_w, lc_pocket + 1]);
        // relief under the cell centre
        translate([cx, cy, z_cup_top - lc_pocket - relief_h])
            cylinder(d = relief_d, h = relief_h + eps);
        // wire slot out of the cup (towards seat centre)
        translate([cx - cup_w/2 - 1, cy - 5, z_cup_top - lc_pocket - 2])
            cube([cup_w/2 + 1, 10, lc_pocket + 3]);
        // wire notches through seam walls & ribs
        for (n = wire_notches, r = [[-1, wall + 2], [T/2 - rib_w/2 - 1, rib_w + 2]]) {
            translate([r[0], n - 6, base_t]) cube([r[1], 12, 5]);      // through ribs parallel to y
            translate([n - 6, r[0], base_t]) cube([12, r[1], 5]);      // through ribs parallel to x
        }
        // seam bolt holes (M4)
        for (s = bot_seam_holes) {
            translate([-1, s, base_t + rib_b/2 + 1.5]) rotate([0, 90, 0]) cylinder(d = m4, h = wall + 2);
            translate([s, -1, base_t + rib_b/2 + 1.5]) rotate([-90, 0, 0]) cylinder(d = m4, h = wall + 2);
        }
        // electronics-box mounting holes (M3) on both outer walls
        for (s = box_holes) {
            translate([Tb - wall - 1, s, 8]) rotate([0, 90, 0]) cylinder(d = m3, h = wall + 2);
            translate([s, Tb - wall - 1, 8]) rotate([-90, 0, 0]) cylinder(d = m3, h = wall + 2);
        }
        // cable pass on both outer walls
        translate([Tb - wall - 1, cable_x - 6, base_t + 1]) cube([wall + 2, 12, 7]);
        translate([cable_x - 6, Tb - wall - 1, base_t + 1]) cube([12, wall + 2, 7]);
        // recess for an anti-slip rubber pad under the cup
        translate([cx - 20, cy - 20, -1]) cube([40, 40, 1 + 0.8]);
    }
}

// ---------------------------------------------------------------------
//  TOP TILE  (print 4x, print UPSIDE-DOWN: flat seat face on the bed)
// ---------------------------------------------------------------------
module top_tile() {
    difference() {
        union() {
            translate([0, 0, z_top_u]) cube([T, T, top_t]);
            // seam ribs
            translate([0, 0, z_top_u - rib_t]) cube([wall, T, rib_t + eps]);
            translate([0, 0, z_top_u - rib_t]) cube([T, wall, rib_t + eps]);
            // stiffening grid
            for (g = top_grid) {
                translate([g - rib_w/2, 0, z_top_u - rib_t]) cube([rib_w, T, rib_t + eps]);
                translate([0, g - rib_w/2, z_top_u - rib_t]) cube([T, rib_w, rib_t + eps]);
            }
            // skirt (keeps the top centred on the bottom)
            translate([T - skirt_t, 0, skirt_bot]) cube([skirt_t, T, z_top_u - skirt_bot + eps]);
            translate([0, T - skirt_t, skirt_bot]) cube([T, skirt_t, z_top_u - skirt_bot + eps]);
            // presser boss
            translate([cx, cy, z_boss_bot]) cylinder(d = boss_d, h = z_top_u - z_boss_bot + eps);
        }
        // keep ribs away from the load cell / cup
        translate([cx - cup_w/2 - 3, cy - cup_w/2 - 3, 0]) cube([cup_w + 6, cup_w + 6, z_boss_bot]);
        // keep ribs clear of the bottom outer walls
        translate([Tb - wall - 1, -1, 0]) cube([T - skirt_t - (Tb - wall - 1), T - skirt_t + 1, base_t + outer_h + 3]);
        translate([-1, Tb - wall - 1, 0]) cube([T - skirt_t + 1, T - skirt_t - (Tb - wall - 1), base_t + outer_h + 3]);
        // set-screw hole through boss & plate (adjust from the top with a hex key)
        translate([cx, cy, z_boss_bot - 1]) cylinder(d = m4, h = 50);
        // captive M4 nut (inserted from the +x side)
        translate([cx, cy, z_boss_bot + 6])
            hull() {
                cylinder(d = nut4_af / cos(30), h = nut4_h, $fn = 6);
                translate([boss_d, 0, 0]) cylinder(d = nut4_af / cos(30), h = nut4_h, $fn = 6);
            }
        // seam bolt holes (M4)
        for (s = top_seam_holes) {
            translate([-1, s, z_top_u - rib_t/2]) rotate([0, 90, 0]) cylinder(d = m4, h = wall + 2);
            translate([s, -1, z_top_u - rib_t/2]) rotate([-90, 0, 0]) cylinder(d = m4, h = wall + 2);
        }
    }
}

// ---------------------------------------------------------------------
//  ELECTRONICS BOX  (mounts on the outer wall of one bottom tile)
//  drawn in tile coordinates, attached to the y = Tb edge
// ---------------------------------------------------------------------
bx_y0 = T + bx_gap;                  // box front face
bx_OL = bx_L + 2 * bx_w;
bx_OW = bx_W + 2 * bx_w;
bx_OH = bx_H + bx_fl;
bx_x0 = T/2 - bx_OL/2;
post_d = 8;
posts = [[bx_x0 + bx_w + post_d/2 - 1, bx_y0 + bx_w + post_d/2 - 1],
         [bx_x0 + bx_OL - bx_w - post_d/2 + 1, bx_y0 + bx_w + post_d/2 - 1],
         [bx_x0 + bx_w + post_d/2 - 1, bx_y0 + bx_OW - bx_w - post_d/2 + 1],
         [bx_x0 + bx_OL - bx_w - post_d/2 + 1, bx_y0 + bx_OW - bx_w - post_d/2 + 1]];

module box() {
    difference() {
        union() {
            // shell
            difference() {
                translate([bx_x0, bx_y0, 0]) cube([bx_OL, bx_OW, bx_OH]);
                translate([bx_x0 + bx_w, bx_y0 + bx_w, bx_fl]) cube([bx_L, bx_W, bx_H + 1]);
            }
            // lid screw posts
            for (p = posts) translate([p[0], p[1], 0]) cylinder(d = post_d, h = bx_OH);
            // PCB standoffs
            for (i = [-1, 1], j = [-1, 1])
                translate([T/2 + i * pcb_dx/2, bx_y0 + bx_OW/2 + j * pcb_dy/2, 0])
                    cylinder(d = 6, h = bx_fl + standoff_h);
            // mounting ear (goes under the seat skirt)
            translate([T/2 - 55, Tb, 0]) cube([110, 3, 13]);
            translate([T/2 - 55, Tb, 0]) cube([110, bx_y0 - Tb + 1, 4]);
        }
        // lid screw holes
        for (p = posts) translate([p[0], p[1], 4]) cylinder(d = m3_tap, h = bx_OH);
        // PCB standoff holes
        for (i = [-1, 1], j = [-1, 1])
            translate([T/2 + i * pcb_dx/2, bx_y0 + bx_OW/2 + j * pcb_dy/2, 1])
                cylinder(d = m3_tap, h = 20);
        // ear mounting holes (M3) matching the seat wall
        for (s = box_holes) translate([s, Tb - 1, 8]) rotate([-90, 0, 0]) cylinder(d = m3, h = 5);
        // cable pass: through ear and box front wall
        translate([cable_x - 6, Tb - 1, base_t + 1]) cube([12, bx_y0 - Tb + bx_w + 2, 7]);
        // USB opening (left end)
        translate([bx_x0 - 1, bx_y0 + bx_OW/2 - 7, bx_fl + standoff_h - 1]) cube([bx_w + 2, 14, 9]);
        // power switch (right end, 12 mm)
        translate([bx_x0 + bx_OL - bx_w - 1, bx_y0 + bx_OW/2, bx_fl + bx_H/2 + 3])
            rotate([0, 90, 0]) cylinder(d = 12.2, h = bx_w + 2);
    }
}

module lid() {
    lip = 1.6;
    difference() {
        union() {
            translate([bx_x0, bx_y0, 0]) cube([bx_OL, bx_OW, 2.4]);
            // locating lip
            difference() {
                translate([bx_x0 + bx_w + 0.3, bx_y0 + bx_w + 0.3, 2.4 - eps]) cube([bx_L - 0.6, bx_W - 0.6, 3]);
                translate([bx_x0 + bx_w + 0.3 + lip, bx_y0 + bx_w + 0.3 + lip, 2]) cube([bx_L - 0.6 - 2*lip, bx_W - 0.6 - 2*lip, 5]);
                for (p = posts) translate([p[0], p[1], 0]) cylinder(d = post_d + 1, h = 10);
            }
        }
        for (p = posts) translate([p[0], p[1], -1]) {
            cylinder(d = m3, h = 10);
            cylinder(d1 = 6.5, d2 = m3, h = 1.8);           // countersink (lid is printed flat side down)
        }
        // buzzer grille (12 mm buzzer)
        for (a = [0 : 60 : 359]) translate([bx_x0 + 30 + 4.5 * cos(a), bx_y0 + bx_OW/2 + 4.5 * sin(a), -1]) cylinder(d = 2.2, h = 10);
        translate([bx_x0 + 30, bx_y0 + bx_OW/2, -1]) cylinder(d = 2.2, h = 10);
        // status LEDs (5 mm): OK / bad posture
        for (k = [0, 1]) translate([bx_x0 + bx_OL - 30, bx_y0 + bx_OW/2 - 8 + 16 * k, -1]) cylinder(d = 5.2, h = 10);
    }
}

// ---------------------------------------------------------------------
//  Stand-alone parts if you prefer wooden / MDF plates (screw them on)
// ---------------------------------------------------------------------
module cup_only() {
    fl = 14; // flange
    difference() {
        union() {
            translate([-cup_w/2 - fl, -cup_w/2 - fl, 0]) cube([cup_w + 2*fl, cup_w + 2*fl, 3]);
            translate([-cup_w/2, -cup_w/2, 0]) cube([cup_w, cup_w, cup_h]);
        }
        translate([-lc_w/2, -lc_w/2, cup_h - lc_pocket]) cube([lc_w, lc_w, lc_pocket + 1]);
        translate([0, 0, cup_h - lc_pocket - relief_h]) cylinder(d = relief_d, h = relief_h + eps);
        translate([-cup_w/2 - fl - 1, -5, cup_h - lc_pocket - 2]) cube([cup_w/2 + fl + 1, 10, lc_pocket + 3]);
        for (i = [-1, 1], j = [-1, 1]) translate([i * (cup_w/2 + fl/2), j * (cup_w/2 + fl/2), -1]) {
            cylinder(d = 4.5, h = 10);
            translate([0, 0, 1.2]) cylinder(d1 = 4.5, d2 = 9, h = 2.4);
        }
    }
}

module presser_only() {
    fl = 12;
    h  = 12;
    difference() {
        union() {
            translate([-20, -20, 0]) cube([40, 40, 3]);
            cylinder(d = boss_d, h = h);
        }
        translate([0, 0, -1]) cylinder(d = m4, h = h + 2);
        translate([0, 0, 6])
            hull() {
                cylinder(d = nut4_af / cos(30), h = nut4_h, $fn = 6);
                translate([boss_d, 0, 0]) cylinder(d = nut4_af / cos(30), h = nut4_h, $fn = 6);
            }
        for (i = [-1, 1], j = [-1, 1]) translate([i * 14, j * 14, -1]) {
            cylinder(d = 4.5, h = 10);
            translate([0, 0, 1.2]) cylinder(d1 = 4.5, d2 = 9, h = 2.4);
        }
    }
}

// ---------------------------------------------------------------------
//  Dummy load cell (for the assembly view only)
// ---------------------------------------------------------------------
module dummy_cell() {
    color("silver") translate([cx - 17, cy - 17, z_cup_top - lc_pocket]) cube([34, 34, lc_h - 2]);
    color("silver") translate([cx, cy, z_cup_top - lc_pocket]) cylinder(d = 8, h = lc_h);
}

module set_screw() {
    color("dimgray") translate([cx, cy, z_cell_top]) cylinder(d = 4, h = 20);
}

// ---------------------------------------------------------------------
//  Layout
// ---------------------------------------------------------------------
module seat(lift = 0) {
    for (k = [0 : 3]) rotate([0, 0, 90 * k]) {
        color("SteelBlue") bottom_tile();
        dummy_cell();
        translate([0, 0, lift]) {
            set_screw();
            color("Orange", 0.85) top_tile();
        }
    }
    // box on the rear edge (+y) of tile 0
    color("DarkSlateGray") box();
    color("LightGray") translate([0, 0, bx_OH + 0.5 + lift / 3]) lid();
}

if (part == "assembly")       seat(0);
else if (part == "exploded")  seat(60);
else if (part == "bottom_tile") bottom_tile();
else if (part == "top_tile")  translate([0, 0, z_top_u + top_t]) rotate([180, 0, 0]) translate([0, -T, 0]) top_tile();
else if (part == "box")       translate([-bx_x0, -Tb, 0]) box();
else if (part == "lid")       translate([-bx_x0, -bx_y0, 0]) lid();
else if (part == "cup_only")  cup_only();
else if (part == "presser_only") presser_only();
