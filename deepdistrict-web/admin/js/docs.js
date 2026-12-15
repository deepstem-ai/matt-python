/* ==========================================================================
   DeepDistrict back office — documents
   Receipt, fee notice, learning schedule and the "enrolment pack", all with
   the DeepDistrict logo and an official stamp. Shared exporters (PDF, PNG,
   print) and sending by email (server SMTP) or sharing.
   ========================================================================== */
(function () {
  "use strict";
  var A = window.DDA, L = A.L, esc = A.esc, $ = A.$;
  var LOGO = "../assets/images/brand/logo-horizontal.png?v=601", MARK = "../assets/images/brand/logo-mark.png";

  /* ------------------------------------------------------------ stamp & header
     The seal is drawn entirely in vector (the D mark included), in one ink colour, so it stays sharp on screen, in PDF,
     PNG and print. A.markSVG(cls) gives the same mark in full colour for headers and signatures. */
  var MARK_D = "M84,10 H298 C392,10 446,64 446,140 C446,216 392,270 298,270 H54 L186,166 V210 H298 C337,210 358,182 358,140 C358,98 337,70 298,70 H132 Z",
    MARK_SW = "M12,262 C80,186 310,56 594,4 C340,66 140,170 58,270 C46,284 20,282 12,262 Z",
    MARK_TOP = "M100,22 H298 C380,22 432,70 436,132";   // engraved bevel line on the top bar (gives the one-ink mark its depth)
  /* one-ink mark (r54 logo): the swoosh cuts a real gap through the D (a mask, not white paint), and a fine engraved
     bevel line gives it depth, so it reads well on paper, PDF and any background */
  A.markMono = function (x, y, w) {
    var k = w / 600;
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')">' +
      '<defs><mask id="dd-st-gap" maskUnits="userSpaceOnUse" x="-20" y="-20" width="640" height="330"><rect x="-20" y="-20" width="640" height="330" fill="#fff"/>' +
      '<path d="' + MARK_SW + '" fill="#000" stroke="#000" stroke-width="22" stroke-linejoin="round"/><path d="' + MARK_TOP + '" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/></mask></defs>' +
      '<g mask="url(#dd-st-gap)"><path d="' + MARK_D + '" fill="currentColor"/></g>' +
      '<path d="' + MARK_SW + '" fill="currentColor"/></g>';
  };
  /* "DEEP DISTRICT" wordmark in the logo's own letters (traced from the owner's logo), one ink, for the seal */
  var WM_W = 1128, WM_D = "M62.9,52.7C66.9,52.2 67.4,52.1 68.3,51.8C68.7,51.7 69.5,51.5 70,51.4C70.4,51.3 71.1,51.1 71.5,50.9C71.9,50.7 72.4,50.5 72.7,50.4C73,50.3 73.4,50.1 73.7,50C74,49.8 74.4,49.6 74.6,49.5C75.3,49.3 77.8,47.7 78.8,46.8C80.4,45.6 82.1,43.6 82.8,42.2C83.4,41.2 84,39.9 84.1,39.3C84.2,38.9 84.4,38.2 84.6,37.7L84.9,36.8L85,28.3L85,19.7L84.9,18L84.8,16.2L84.5,15.5C84.4,15.1 84.2,14.5 84.1,14.2C83.6,12 80.9,8 78.9,6.4C77.4,5.2 76.7,4.7 76.1,4.4C75.8,4.3 75.4,4 75.2,3.9C75.1,3.8 74.5,3.5 74.1,3.3C73.7,3.2 73.1,2.9 72.9,2.8C72.6,2.6 72.1,2.4 71.6,2.3C71.2,2.2 70.5,2 70.1,1.8C69.7,1.7 68.8,1.4 68.2,1.3C67.5,1.2 66.7,1 66.3,0.9L65.7,0.6L62.9,0.4L60.1,0.3L30.2,0.3L0.4,0.3L0.1,0.4C-0,0.5 -0.2,0.7 -0.2,0.8C-0.3,1.2 -0.4,12.6 -0.4,32.1L-0.4,52.2L-0.1,52.5L0.3,52.9L1.7,52.9C2.5,52.9 16.1,52.9 31.9,52.9L60.6,52.9L62.9,52.7ZM288.3,52.8C288.4,52.7 288.5,52.6 288.7,52.4L288.9,52.2L288.9,47.3L288.9,42.3L288.8,42.1C288.7,41.9 288.5,41.7 288.4,41.6L288.1,41.5L258.8,41.5L229.5,41.5L229.3,41.3L229,41.1L229,36.5L229.1,31.9L229.3,31.7L229.5,31.5L250.2,31.5L270.8,31.5L271.2,31.3L271.6,31.1L271.7,30.7L271.9,30.4L271.9,26.2L271.9,22.1L271.7,21.9C271.7,21.7 271.4,21.6 271.2,21.5L270.8,21.3L242.3,21.4L213.8,21.5L213.5,21.6C213.3,21.7 213.1,21.9 213,22.1C213,22.2 213,29.1 213,37.3L213,52.2L213.3,52.5L213.6,52.8L237.8,52.9C265.6,53 288,52.9 288.3,52.8ZM323.7,52.9C327.2,52.9 330.2,52.8 330.3,52.8C330.5,52.7 330.7,52.5 330.8,52.4L331,52.1L331,45.1C331,41.2 331.1,37.9 331.1,37.7C331.2,37.5 331.4,37.3 331.5,37.1L331.8,37L349,36.9C358.5,36.9 368,36.9 370.2,36.9L374.3,36.8L376.1,36.5C378.6,36.1 379.1,36.1 380.6,35.6C384.5,34.3 387.6,31.8 389.4,28.5C390,27.4 390.7,25 390.9,23.6C390.9,23 391,20.8 391,18.8L391,15.1L390.8,14C390.3,10.7 388.7,7.9 386.2,5.5C385,4.5 384.2,3.9 383,3.3C382.6,3.2 382.2,2.9 382,2.8C381.9,2.6 381.4,2.4 381,2.3C380.6,2.2 380,2 379.7,1.8C379.1,1.6 377.3,1.1 375.7,0.7C375.3,0.6 374.1,0.5 373.2,0.4L371.4,0.2L343.6,0.2L315.8,0.2L315.5,0.4C315.2,0.6 315.1,1 315.3,1.6L315.5,2L316.5,2.8C317,3.2 317.7,3.7 318,3.9C319.3,4.9 322.1,7.5 323.7,9.2L325.4,11L325.9,11.2L326.4,11.4L347.8,11.4L369.2,11.5L369.9,11.6C370.9,11.8 372.5,12.5 373.3,13C373.6,13.2 374.1,13.7 374.4,14L375,14.6L375.2,15.5C375.6,16.7 375.7,18 375.6,19.8L375.5,21.3L375.3,22.2L375,23L374.3,23.7C374,24 373.5,24.5 373.3,24.6C373.1,24.7 372.8,24.9 372.6,25.1C372.5,25.2 371.6,25.4 370.8,25.6L369.2,26L342.6,26.1L315.9,26.1L315.6,26.3C315.4,26.4 315.2,26.6 315.1,26.8L315,27.1L315,39.5L314.9,52L315.2,52.4C315.5,52.8 316.2,53 316.9,53C317.2,52.9 320.3,52.9 323.7,52.9ZM186.7,52.5L187,52.1L187,47.1L186.9,42L186.6,41.8L186.3,41.5L157.2,41.5L128.1,41.5L127.7,41.3C127.4,41.2 127.2,41.1 127.2,41C127.2,39.5 127.2,32.4 127.3,32.2C127.4,32 127.6,31.8 127.8,31.7L128.2,31.5L148.4,31.5L168.6,31.5L169,31.3C169.2,31.2 169.4,31 169.5,30.9L169.7,30.6L169.6,26.5L169.6,22.4L169.5,22.1C169.4,21.9 169.3,21.7 169.1,21.6L168.8,21.4L140.5,21.4L112.2,21.4L111.8,21.6C111.6,21.7 111.3,21.9 111.3,22L111.1,22.3L111.2,37.1C111.2,45.2 111.3,51.9 111.3,52.1C111.3,52.2 111.5,52.4 111.7,52.6L112.2,52.9L149.3,52.9L186.4,52.8L186.7,52.5ZM16.5,41.4C16.4,41.4 16.1,41.2 16,41.1L15.8,40.7L15.7,28.9C15.7,22.3 15.7,16 15.6,14.9L15.5,12.8L15.8,12.3C15.9,12 16.1,11.7 16.2,11.7L16.5,11.5L37.2,11.5L57.9,11.5L58.7,11.6C60.3,11.9 62.2,12.6 63.1,13.1C64.3,13.7 65,14.2 65.9,15.4L66.7,16.3L67.2,17.4C67.4,18 67.7,18.7 67.8,19.1L67.9,19.7L68,26.1L68,32.5L67.9,33.5L67.7,34.5L67.4,35.2C67.2,35.5 67,36.1 66.9,36.3C66.5,37.5 65.3,38.8 63.6,39.7C62.5,40.3 61.5,40.6 59.6,41L58.3,41.3L56.2,41.4L54.1,41.5L35.4,41.5C25.2,41.5 16.7,41.4 16.5,41.4ZM186.4,11.2L186.7,11L186.8,10.6C186.9,10.3 186.9,8 186.8,5.4L186.8,0.7L186.6,0.6C186.4,0.5 186.2,0.4 185.9,0.3C185.7,0.3 169,0.2 148.8,0.2L112,0.2L111.7,0.5L111.3,0.7L111.3,5.4C111.4,7.9 111.4,10.1 111.4,10.4L111.5,10.8L111.8,11L112.1,11.2L114,11.2C115.1,11.3 116.5,11.3 117.1,11.4C117.8,11.4 133.6,11.5 152.2,11.4L186.1,11.4L186.4,11.2ZM288.1,11.3C288.3,11.2 288.6,11 288.6,10.9L288.8,10.7L288.8,5.8L288.8,1L288.6,0.8C288.6,0.7 288.4,0.5 288.2,0.4L287.8,0.3L266.5,0.2C254.8,0.2 238.1,0.2 229.3,0.3L213.5,0.3L213.3,0.6L213,0.9L213,5.8L213.1,10.7L213.3,11C213.4,11.1 213.8,11.3 214,11.4C214.3,11.4 231,11.5 251.1,11.5L287.7,11.5L288.1,11.3ZM514.9,52.7C518.9,52.2 519.4,52.1 520.3,51.8C520.7,51.7 521.5,51.5 522,51.4C522.4,51.3 523.1,51.1 523.5,50.9C523.9,50.7 524.4,50.5 524.7,50.4C525,50.3 525.4,50.1 525.7,50C526,49.8 526.4,49.6 526.6,49.5C527.3,49.3 529.8,47.7 530.8,46.8C532.4,45.6 534.1,43.6 534.8,42.2C535.4,41.2 536,39.9 536.1,39.3C536.2,38.9 536.4,38.2 536.6,37.7L536.9,36.8L537,28.3L537,19.7L536.9,18L536.8,16.2L536.5,15.5C536.4,15.1 536.2,14.5 536.1,14.2C535.6,12 532.9,8 530.9,6.4C529.4,5.2 528.7,4.7 528.1,4.4C527.8,4.3 527.4,4 527.2,3.9C527.1,3.8 526.5,3.5 526.1,3.3C525.7,3.2 525.1,2.9 524.9,2.8C524.6,2.6 524.1,2.4 523.6,2.3C523.2,2.2 522.5,2 522.1,1.8C521.7,1.7 520.8,1.4 520.2,1.3C519.5,1.2 518.7,1 518.3,0.9L517.7,0.6L514.9,0.4L512.1,0.3L482.2,0.3L452.4,0.3L452.1,0.4C452,0.5 451.8,0.7 451.8,0.8C451.7,1.2 451.6,12.6 451.6,32.1L451.6,52.2L451.9,52.5L452.3,52.9L453.7,52.9C454.5,52.9 468.1,52.9 483.9,52.9L512.6,52.9L514.9,52.7ZM468.5,41.4C468.4,41.4 468.1,41.2 468,41.1L467.8,40.7L467.7,28.9C467.7,22.3 467.7,16 467.6,14.9L467.5,12.8L467.8,12.3C467.9,12 468.1,11.7 468.2,11.7L468.5,11.5L489.2,11.5L509.9,11.5L510.7,11.6C512.3,11.9 514.2,12.6 515.1,13.1C516.3,13.7 517,14.2 517.9,15.4L518.7,16.3L519.2,17.4C519.4,18 519.7,18.7 519.8,19.1L519.9,19.7L520,26.1L520,32.5L519.9,33.5L519.7,34.5L519.4,35.2C519.2,35.5 519,36.1 518.9,36.3C518.5,37.5 517.3,38.8 515.6,39.7C514.5,40.3 513.5,40.6 511.6,41L510.3,41.3L508.2,41.4L506.1,41.5L487.4,41.5C477.2,41.5 468.7,41.4 468.5,41.4ZM869.4,53L877.2,53L877.4,52.8L877.6,52.6L877.6,52.2L877.6,51.8L876.7,51.1C876.2,50.7 875.1,49.7 874.3,48.8C873.5,48 872.1,46.7 871.2,45.8C870.3,45 869.4,44.2 869.2,43.9C869,43.7 868.2,43 867.5,42.4C865.9,41 865.7,40.8 864.1,39.2C863.4,38.5 862.3,37.6 861.7,37.1C861,36.6 860.5,36 860.4,35.9L860.4,35.7L860.6,35.5L860.8,35.3L861.6,35.2C862.4,35 864.2,34.4 865.9,33.6C867.4,32.9 869,31.8 870.7,30.2C871.8,29 872.4,28.2 873.2,26.6L873.7,25.5L874.1,23.8L874.6,22.1L874.6,18.7L874.5,15.3L874.1,13.7C873.8,12 872.9,9.8 872.5,9.3C872.4,9.2 872.1,8.8 871.8,8.4C870.9,7 868.9,5.1 867.6,4.4C867.4,4.3 867,4 866.8,3.9C866.5,3.7 866,3.4 865.7,3.3C865.3,3.1 865,2.9 864.9,2.8C864.7,2.6 862.6,1.9 861.6,1.6C861.2,1.5 860.6,1.3 860.2,1.2C859.8,1.1 859,0.9 858.6,0.8C858.1,0.6 856.8,0.5 855.6,0.4L853.6,0.2L826.3,0.2L799,0.2L798.8,0.5C798.6,0.6 798.5,0.8 798.5,0.9C798.5,1.2 799.2,2 799.8,2.4C800.1,2.6 800.8,3.1 801.3,3.6C801.8,4 802.8,4.9 803.4,5.5C804.1,6.1 805,7 805.4,7.4C805.9,7.8 806.4,8.4 806.6,8.6C806.8,8.8 807.2,9.3 807.4,9.6C808.2,10.5 808.6,10.9 809,11.1L809.4,11.3L830.7,11.3L851.9,11.4L852.7,11.5C853.7,11.7 855.4,12.3 856.1,12.7C856.7,13.1 857.6,14.1 858,14.9L858.3,15.6L858.4,17.4L858.5,19.2L858.4,20.4C858.2,21.9 858,22.2 857.1,23.2L856.3,24L855.1,24.6C853.9,25.2 852.7,25.6 851.2,25.9C850.9,26 839.1,26 825,26L799.3,26L799,26.2C798.8,26.4 798.6,26.6 798.5,26.8L798.4,27.1L798.3,39.5L798.3,52L798.5,52.3C798.7,52.5 798.9,52.7 799,52.8L799.2,52.9L806.3,52.9C810.2,52.9 813.5,52.9 813.6,52.9C813.7,52.9 813.9,52.7 814,52.5L814.2,52.1L814.2,44.7L814.2,37.3L814.4,37C814.5,36.8 814.7,36.6 814.9,36.5L815.2,36.4L828.3,36.4L841.5,36.3L841.9,36.7C842.2,36.9 845,39.6 848.1,42.7C855.6,50.2 857.9,52.3 858.6,52.8L859.2,53.2L860.4,53.1C861,53.1 865.1,53 869.4,53ZM578,52.8C578.1,52.7 578.3,52.5 578.5,52.4L578.8,52.1L578.7,26.6L578.7,1.2L578.5,0.9C578.4,0.8 578.2,0.6 578.1,0.5L577.8,0.3L570.8,0.3C567,0.2 563.7,0.3 563.5,0.3C563.4,0.4 563.2,0.5 563.1,0.7L563,0.9L562.9,26.4L562.8,51.9L563,52.3L563.2,52.7L563.6,52.9L563.9,53L570.8,53L577.7,52.9L578,52.8ZM663.2,52.8C663.8,52.7 665.1,52.6 666,52.5L667.7,52.3L669.1,51.8C669.8,51.6 670.7,51.3 671.1,51.1C672.8,50.4 673.5,50.1 673.7,49.9C673.8,49.8 674.2,49.6 674.5,49.4C674.7,49.3 675,49.1 675.1,49C675.1,49 675.4,48.7 675.8,48.5C677.3,47.4 679,45.4 680.3,43.1L680.8,42.2L680.9,41.3C681,40.9 681.2,40.1 681.3,39.7L681.5,38.8L681.5,36.7L681.5,34.7L681.1,32.9L680.8,31.2L680.2,30.1C679.5,28.7 679,28 677.8,26.9C676.7,25.7 674.5,24.2 673.1,23.6C672.9,23.5 672.3,23.2 671.8,23C671.3,22.7 670.5,22.5 670.1,22.3C669.6,22.2 669,22 668.8,21.9C668.3,21.7 667.5,21.5 664.7,21.2L662.8,21L644.4,21L625.9,21L624.6,20.6L623.3,20.3L622.9,19.9C622.7,19.7 622.2,19.3 621.9,19L621.3,18.4L621.1,17.9C621.1,17.7 621,17 620.9,16.5L620.8,15.4L621,14.7L621.1,14L621.7,13.3C622.6,12.2 623.9,11.4 625.1,11.2C626.5,10.9 631,10.8 644.5,10.8L658.3,10.8L659.6,11L660.9,11.1L668.8,11.1L676.7,11.2L677,10.9C677.1,10.7 677.3,10.4 677.3,10.2C677.4,10 677.4,7.8 677.4,5.3L677.3,0.8L677,0.5L676.6,0.2L650.8,0.2L624.9,0.2L622.9,0.3C621.7,0.4 620.5,0.6 620.2,0.7C617.4,1.5 616.7,1.7 616.5,1.8C616.3,1.9 615.9,2.1 615.5,2.3C614.7,2.5 612.7,3.6 612.3,3.9C612.2,4 611.9,4.2 611.7,4.3C611.3,4.5 609.2,6.5 608.5,7.4C607.7,8.3 607.3,9.2 606.8,10.5C606.1,12.3 605.9,13.5 605.8,15.8L605.7,17.7L605.9,19.2L606,20.7L606.4,21.8C607.1,23.9 607.9,25.1 609.4,26.6C611,28.1 611.4,28.4 613.2,29.2C613.6,29.4 614.3,29.7 614.7,29.9C615.1,30.1 615.7,30.3 616.1,30.4C616.5,30.5 617.3,30.7 617.9,30.8L618.9,31.1L620.7,31.3L622.4,31.4L640.4,31.4L658.3,31.4L659.6,31.6C660.3,31.7 661.5,32 662.2,32.2L663.5,32.6L664.1,33.2C664.5,33.5 665,34.1 665.3,34.5L665.7,35.3L665.9,36L666,36.7L665.9,37.4L665.8,38.2L665.2,39.1L664.6,40L663.9,40.5C663.1,41.1 662.4,41.4 661.1,41.7L660.1,41.9L634.1,42L608.1,42L607.8,42.2C607.6,42.3 607.3,42.5 607.3,42.6L607.1,42.8L607.1,47.5L607.1,52.2L607.3,52.4C607.5,52.6 607.8,52.7 608,52.8L608.4,53L635.3,53L662.1,52.9L663.2,52.8ZM743.8,52.8C744,52.7 744.2,52.4 744.4,52.2L744.6,51.8L744.5,33.6C744.5,23.6 744.5,14.6 744.5,13.7C744.4,12.7 744.5,11.9 744.5,11.7C744.6,11.6 744.8,11.4 745,11.4L745.3,11.2L751.2,11.2C757.3,11.1 758.4,11.1 761.9,10.6C764.4,10.4 768.4,10.2 772,10.2L774.7,10.2L775.1,9.7C775.3,9.5 775.6,9.1 775.6,8.8C775.7,8.6 775.7,6.6 775.7,4.6L775.8,0.8L775.6,0.6C775.4,0.5 775.2,0.3 775.1,0.3L774.9,0.1L771.3,0.2C769.3,0.2 752.5,0.2 733.9,0.2L700,0.2L699.7,0.5L699.3,0.7L699.3,2.8C699.3,3.9 699.3,5.6 699.4,6.6L699.5,8.3L699.7,8.7C699.8,9 700,9.2 700.2,9.3L700.5,9.5L701.3,9.4L702.2,9.2L705.9,9L709.7,8.9L716.9,9C720.9,9.1 725.2,9.2 726.4,9.3L728.6,9.4L728.8,9.6C729,9.7 729.2,9.9 729.3,10.1L729.4,10.5L729.3,13L729.1,15.6L729.1,33.9L729.1,52.1L729.3,52.4C729.5,52.5 729.7,52.7 729.9,52.8L730.3,53L736.9,53L743.4,52.9L743.8,52.8ZM918.9,52.8C919,52.7 919.2,52.5 919.3,52.3L919.5,52.1L919.5,33.6C919.5,23.5 919.5,13.6 919.4,11.7C919.4,9.7 919.3,6.5 919.3,4.5L919.3,0.8L919,0.6L918.7,0.3L911.9,0.2C908.1,0.2 904.9,0.2 904.6,0.2C904.4,0.3 904.1,0.4 904,0.6L903.8,0.9L903.8,26.5L903.8,52L903.9,52.3C904,52.5 904.1,52.7 904.3,52.8L904.5,53L911.6,53L918.6,52.9L918.9,52.8ZM1017,52.9C1020.9,52.9 1024.3,52.8 1024.4,52.8C1024.6,52.7 1024.8,52.5 1025,52.4L1025.3,52.1L1025.2,47.3L1025.2,42.6L1025.1,42.2C1025,42 1024.8,41.8 1024.7,41.7L1024.5,41.5L999.1,41.4L973.7,41.4L972.9,41.3C972.5,41.2 971.6,41 970.9,40.7L969.6,40.3L968.6,39.6L967.6,39L966.9,38.1C966.5,37.7 965.9,36.9 965.7,36.4L965.2,35.5L964.9,33.7L964.6,31.8L964.5,27L964.3,22.1L964.5,20.6C964.7,19.8 964.9,18.6 965,18L965.2,16.8L965.8,15.9C966.5,14.7 967.4,13.8 968.7,13C970,12.3 971.5,11.7 973,11.5L974.2,11.3L999.3,11.3L1024.5,11.3L1024.7,11.1C1024.9,10.9 1025,10.6 1025.1,10.4L1025.2,10L1025.1,6.6C1025.1,4.7 1025.1,2.7 1025.1,2.1L1025.2,0.9L1024.8,0.6L1024.5,0.3L1023.9,0.2C1023.5,0.2 1011.2,0.2 996.4,0.2L969.7,0.3L967.9,0.5C967,0.6 965.8,0.8 965.4,0.9C965,1 964.2,1.2 963.6,1.3C963,1.5 962.3,1.7 962,1.8C961.7,2 961.1,2.2 960.6,2.3C960.2,2.4 959.6,2.7 959.2,2.9C958.9,3.1 958.5,3.3 958.2,3.4C958,3.5 957.5,3.7 957.2,4C956.8,4.2 956.5,4.4 956.4,4.4C956.4,4.4 956.1,4.6 955.9,4.8C955.6,4.9 955.2,5.2 954.9,5.4C953.7,6.1 951.9,7.9 950.6,9.7C949.3,11.5 948.3,14 948,16.4L947.8,17.6L947.8,26.4L947.8,35.2L948,36.3C948.4,39.1 949.8,42.1 951.7,44.4C952.8,45.8 955.1,47.8 956.4,48.6C956.6,48.7 956.9,48.9 957.1,49C957.2,49.1 957.6,49.3 957.9,49.5C958.3,49.6 958.8,49.9 959.1,50C959.4,50.2 959.7,50.4 959.8,50.4C959.9,50.4 960.3,50.6 960.8,50.8C961.2,51.1 962.1,51.4 962.7,51.5C963.2,51.6 964,51.9 964.4,52L965.1,52.3L966.9,52.5C967.9,52.6 969,52.7 969.4,52.8C969.8,52.8 970.4,52.9 970.7,52.9C971.2,53 1004.7,52.9 1017,52.9ZM1095.9,52.5L1096.3,52.1L1096.2,32C1096.2,20.8 1096.3,11.7 1096.3,11.6C1096.4,11.6 1096.6,11.5 1096.8,11.4L1097.3,11.3L1113,11.3L1128.7,11.3L1128.8,11.1C1128.9,11 1129.1,10.9 1129.1,10.7L1129.3,10.5L1129.3,5.7L1129.2,0.9L1129.1,0.6C1129.1,0.5 1128.9,0.4 1128.7,0.3C1128.6,0.3 1110.4,0.2 1088.4,0.3L1048.4,0.3L1048.2,0.6L1047.9,0.9L1047.9,5.6L1047.9,10.3L1048.1,10.7L1048.3,11.1L1048.8,11.2C1049,11.2 1056.1,11.3 1064.5,11.3L1079.8,11.3L1080.1,11.6L1080.4,11.9L1080.4,32L1080.4,52.2L1080.8,52.6L1081.2,53L1088.4,53L1095.6,52.9L1095.9,52.5Z";
  A.stampHTML = function (date) {
    var o = A.db.org, name = (o.name || "DeepDistrict.si").toUpperCase().slice(0, 24);
    var when = A.parse(date || A.today()).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
    return '<div class="stamp" aria-label="Official seal"><svg viewBox="0 0 220 220" width="138" height="138" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><path id="st-top" d="M 34 110 A 76 76 0 0 1 186 110"/><path id="st-bot" d="M 26 110 A 84 84 0 0 0 194 110"/></defs>' +
      '<g fill="none" stroke="currentColor"><circle cx="110" cy="110" r="105" stroke-width="5"/><circle cx="110" cy="110" r="97.5" stroke-width="1.3"/>' +
      '<circle cx="110" cy="110" r="64" stroke-width="1.8"/><circle cx="110" cy="110" r="59.5" stroke-width=".8"/>' +
      '<circle cx="110" cy="110" r="91" stroke-width="2.6" stroke-dasharray=".1 6.2" stroke-linecap="round"/></g>' +
      '<text font-family="Helvetica, Arial, sans-serif" font-size="15.5" font-weight="800" letter-spacing="3" fill="currentColor"><textPath href="#st-top" startOffset="50%" text-anchor="middle">' + esc(name) + "</textPath></text>" +
      '<text font-family="Helvetica, Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="2.2" fill="currentColor"><textPath href="#st-bot" startOffset="50%" text-anchor="middle">' + "OFFICIAL SEAL" + " · " + esc(when) + "</textPath></text>" +
      '<text x="27" y="115" font-size="13" fill="currentColor" text-anchor="middle">★</text><text x="193" y="115" font-size="13" fill="currentColor" text-anchor="middle">★</text>' +
      '<path d="M 54 98 Q 110 54 166 98" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      A.markMono(79, 79, 62) +
      '<g transform="translate(54 116) scale(' + (112 / WM_W) + ')"><path d="' + WM_D + '" fill="currentColor" fill-rule="evenodd"/></g>' +
      '<path d="M 80 130 H 140" stroke="currentColor" stroke-width="1"/><text x="110" y="142" font-family="Helvetica, Arial, sans-serif" font-size="7" font-weight="700" letter-spacing=".8" fill="currentColor" text-anchor="middle">BANGKOK · THAILAND</text>' +
      "</svg></div>";
  };
  function head(title, sub, no, date) {
    var o = A.db.org;
    return '<header class="rp-head"><img src="' + LOGO + '" alt="DeepDistrict"><div><strong>' + esc(o.name) + "</strong><br>" + esc(o.address || "") + "<br>" + esc([o.email, o.phone].filter(Boolean).join(" · ")) +
      (o.taxId ? "<br>" + L("Tax ID ", "เลขประจำตัวผู้เสียภาษี ") + esc(o.taxId) : "") + "</div></header>" +
      '<div class="doc-title"><h1 class="rp-title">' + title + "</h1>" + (no ? '<dl class="doc-no"><dt>' + L("No.", "เลขที่") + "</dt><dd>" + esc(no) + "</dd><dt>Date</dt><dd>" + esc(A.fmtDateEn(date || A.today())) + "</dd></dl>" : "") + "</div>" +
      (sub ? '<p class="rp-sub">' + sub + "</p>" : "");
  }
  function foot(date, signLabel) {
    return '<footer class="doc-sign"><div class="doc-sign__line"><span></span>' + esc(signLabel || L("Authorised by", "ผู้มีอำนาจลงนาม")) + "<br><b>" + esc(A.db.org.name) + "</b><br>Date " + esc(A.fmtDateEn(date || A.today())) + "</div>" +
      '<div class="doc-sign__seal">' + A.stampHTML(date) + "</div></footer>" +
      '<p class="rp-foot">' + esc(A.db.org.name) + " · " + esc(A.db.org.email || "") + " · " + L("Generated by the DeepDistrict back office", "ออกโดยระบบหลังบ้าน DeepDistrict") + "</p>";
  }
  A.docHead = head; A.docFoot = foot;
  A.docTimeline = function (e, asOf) {
    asOf = asOf || A.today();
    var x = A.asOfStats(e, asOf), today = A.today();
    var pts = x.sessions.filter(function (s) { return s.status !== "rescheduled"; }).map(function (s) { return { date: s.date, mark: !!(s.movedFrom || s.makeUpFor || s.changedFrom), start: s.start, hours: s.hours, status: s.status === "scheduled" && s.date < today ? "overdue" : s.status }; });
    if (!pts.length) return "";
    return '<div class="doc-tl">' + A.lessonSteps(pts, { today: asOf, legend: false }) +
      '<p class="doc-tl__sum"><b>' + L("Learned ", "เรียนแล้ว ") + A.num(x.learned) + "/" + A.num(x.total) + L(" h", " ชม.") + "</b> · " + x.learnedN + L(" lessons done", " ครั้งที่เรียนแล้ว") + " · " + x.leftN + L(" to come", " ครั้งที่เหลือ") + " · " + Math.round(x.pct) + "%</p>" +
      '<p class="tl__legend"><span><i class="tl__dot tl__dot--done"></i>' + L("learned", "เรียนแล้ว") + '</span><span><i class="tl__dot"></i>' + L("booked", "นัดแล้ว") + '</span><span><i class="tl__dot tl__dot--noshow"></i>' + L("no-show", "ขาดเรียน") + '</span><span><i class="tl__dot tl__dot--overdue"></i>' + L("past, not updated", "ผ่านแล้ว ยังไม่อัปเดต") + "</span>" + '<span class="lm-leg"><i></i>' + L("replacement lesson", "คาบทดแทน") + "</span></p></div>";
  };
  function packKeyDates(e) {
    var ls = A.sessionsOf(e.id).filter(function (s) { return s.status !== "cancelled" && s.status !== "rescheduled"; }), today = A.today();
    var nx = ls.filter(function (s) { return s.date >= today && s.status === "scheduled"; })[0];
    var f = function (s) { return s ? esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })) + " " + esc(A.span(s)) : "–"; };
    return '<dl class="rp-meta rp-meta--small"><div><dt>' + L("First lesson", "คาบแรก") + "</dt><dd>" + f(ls[0]) + "</dd></div><div><dt>" + L("Next lesson", "คาบถัดไป") + "</dt><dd>" + f(nx) + "</dd></div><div><dt>" + L("Last lesson", "คาบสุดท้าย") + "</dt><dd>" + f(ls[ls.length - 1]) + "</dd></div>" +
      (e.pattern && e.pattern.length ? "<div><dt>" + L("Regular time", "เวลาเรียนปกติ") + "</dt><dd>" + esc(A.patternText(e.pattern)) + "</dd></div>" : "") + "</dl>" +
      '<p class="rp-small">' + L("The full version lists every lesson.", "ฉบับเต็มแสดงทุกคาบเรียน") + "</p>";
  }
  function learnerBlock(e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId);
    return '<dl class="rp-meta"><div><dt>' + L("Learner", "ผู้เรียน") + "</dt><dd>" + esc(stu.name || "–") + (stu.nick ? " (" + esc(stu.nick) + ")" : "") + "</dd></div>" +
      (g ? "<div><dt>" + L("Parent / guardian", "ผู้ปกครอง") + "</dt><dd>" + esc(g.name) + "</dd></div>" : "") +
      "<div><dt>" + L("Course", "หลักสูตร") + "</dt><dd>" + esc(A.courseName(e.courseCode)) + "</dd></div>" +
      "<div><dt>" + L("Teacher", "ครูผู้สอน") + "</dt><dd>" + esc(A.userName(e.teacherId)) + "</dd></div></dl>";
  }

  /* ------------------------------------------------------------ documents */
  A.receiptHTML = function (p) {
    var e = A.byId("enrolments", p.enrolmentId) || {}, st = e.id ? A.stats(e) : null;
    return '<article class="report doc" id="report">' + head(L("Receipt", "ใบเสร็จรับเงิน"), L("Received with thanks from the learner / parent named below.", "ได้รับเงินจากผู้เรียน / ผู้ปกครองตามรายละเอียดด้านล่างเรียบร้อยแล้ว"), p.ref, p.date) +
      learnerBlock(e) +
      '<table class="rp-tbl doc-items"><thead><tr><th>#</th><th>' + L("Description", "รายการ") + "</th><th>" + L("Amount", "จำนวนเงิน") + "</th></tr></thead><tbody>" +
      "<tr><td>1</td><td>" + esc(A.courseName(e.courseCode)) + "<br><span class=rp-note>" + L("Course fee", "ค่าเรียน") + (st ? " · " + A.num(st.total) + " " + L("hours package", "ชั่วโมง") : "") + (p.note ? " · " + esc(p.note) : "") + "</span></td><td>" + A.money(p.amount) + "</td></tr></tbody>" +
      '<tfoot><tr><th colspan="2">' + L("Total received", "รวมรับเงิน") + "</th><th>" + A.money(p.amount) + "</th></tr></tfoot></table>" +
      '<p class="doc-words">(' + esc(A.bahtText(p.amount)) + ")<br><span>" + esc(A.moneyWords(p.amount)) + "</span></p>" +
      '<dl class="rp-meta rp-meta--small"><div><dt>' + L("Paid by", "ชำระโดย") + "</dt><dd>" + esc(A.methodName(p.method)) + "</dd></div>" +
      (st ? "<div><dt>" + L("Course fee", "ค่าเรียนทั้งหมด") + "</dt><dd>" + A.money(st.fee) + "</dd></div><div><dt>" + L("Paid to date", "ชำระแล้วทั้งหมด") + "</dt><dd>" + A.money(st.paid) + "</dd></div><div><dt>" + L("Balance due", "ยอดคงค้าง") + "</dt><dd>" + A.money(Math.max(0, st.balance)) + "</dd></div>" : "") + "</dl>" +
      '<p class="rp-small">' + L("This is a receipt for course fees and not a tax invoice.", "เอกสารนี้เป็นใบเสร็จรับเงินค่าเรียน ไม่ใช่ใบกำกับภาษี") + "</p>" +
      foot(p.date, L("Received by", "ผู้รับเงิน")) + "</article>";
  };

  // from: "" = the full schedule from the first lesson; a date = only lessons on or after it (numbering stays the same)
  function scheduleSection(e, from, asOf) {
    var st = A.stats(e), n = 0, cum = 0;
    var rows = st.sessions.map(function (s) {
      var counts = s.status !== "cancelled" && s.status !== "rescheduled";
      if (counts) { n++; cum += +s.hours || 0; }
      if (from && s.date < from) return "";
      return "<tr" + (counts ? "" : ' class="is-off"') + "><td>" + (counts ? n : "–") + "</td><td>" + esc(A.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })) + "</td><td>" + esc(A.span(s)) + "</td><td>" + A.num(s.hours) + "</td><td>" + esc(A.modeName(s.mode)) + (s.location ? "<br><span class=rp-note>" + esc(s.location) + "</span>" : "") + "</td><td>" + (A.counts(s) ? "✓ " : "") + esc(A.statusName(s.status)) + (A.markText(s) ? '<br><span class="rp-mark">' + esc(A.markText(s)) + "</span>" : "") + (s.autoDone ? '<br><span class="rp-note">' + L("regular lesson", "เรียนตามปกติ") + "</span>" : "") + (s.movedFrom || s.makeUpFor ? "<br><span class=rp-note>" + (s.makeUpFor ? L("make-up", "ชดเชย") : L("moved", "เลื่อนมา")) + "</span>" : "") + "</td><td>" + (counts ? A.num(cum) : "") + "</td></tr>";
    });
    return '<div class="rp-stats"><div><span>' + L("Total hours", "ชั่วโมงทั้งหมด") + "</span><b>" + A.num(st.total) + "</b></div><div><span>" + L("Learned", "เรียนแล้ว") + "</span><b>" + A.num(st.used) + '</b></div><div class="rp-hi"><span>' + L("Remaining", "คงเหลือ") + "</span><b>" + A.num(st.remaining) + "</b></div><div><span>" + L("Booked", "นัดแล้ว") + "</span><b>" + A.num(st.planned) + "</b></div></div>" +
      (asOf ? (function () {                           // learned / left as of a chosen date
        var x = A.asOfStats(e, asOf);
        return '<p class="rp-sub rp-progress"><b>' + L("As of ", "ณ วันที่ ") + esc(A.fmtDate(asOf)) + ": </b>✓ " + (x.projected ? L("learned (incl. booked) ", "เรียนแล้ว (รวมที่นัดไว้) ") : L("learned ", "เรียนแล้ว ")) +
          A.num(x.learned) + L(" h", " ชม.") + " (" + x.learnedN + L(" lessons", " ครั้ง") + ") &nbsp;·&nbsp; " + L("left ", "คงเหลือ ") + A.num(x.left) + L(" h", " ชม.") + " (" + x.leftN + L(" lessons booked", " ครั้งที่นัดไว้") + ")</p>";
      })() : "") +
      (asOf ? "" : (function () {                     // learned so far and what is left, for parents at a glance
        var live = st.sessions.filter(function (s) { return s.status !== "rescheduled" && s.status !== "cancelled"; });
        var done = live.filter(function (s) { return A.counts(s); }), next = live.filter(function (s) { return s.status === "scheduled"; });
        var d = function (s) { return esc(A.fmtDate(s.date, { day: "numeric", month: "short", year: "numeric" })); };
        return '<p class="rp-sub rp-progress"><b>✓ ' + L("Learned: ", "เรียนแล้ว: ") + "</b>" + done.length + L(" lessons", " ครั้ง") + (done.length ? " (" + L("latest ", "ล่าสุด ") + d(done[done.length - 1]) + ")" : "") +
          " &nbsp;·&nbsp; <b>" + L("Still to come: ", "ยังเหลือ: ") + "</b>" + next.length + L(" lessons", " ครั้ง") + (next.length ? " (" + L("next ", "ครั้งถัดไป ") + d(next[0]) + (next.length > 1 ? ", " + L("last ", "ครั้งสุดท้าย ") + d(next[next.length - 1]) : "") + ")" : "") +
          ' &nbsp;·&nbsp; <span class="rp-note">' + L("updated ", "อัปเดต ") + esc(A.fmtDate(A.today())) + "</span></p>";
      })()) +
      (e.pattern && e.pattern.length ? '<p class="rp-sub"><b>' + L("Regular time: ", "เวลาเรียนปกติ: ") + "</b>" + esc(A.patternText(e.pattern)) + "</p>" : "") +
      '<table class="rp-tbl"><thead><tr><th>#</th><th>' + L("Date", "วันที่") + "</th><th>" + L("Time", "เวลา") + "</th><th>" + L("Hours", "ชม.") + "</th><th>" + L("Where", "รูปแบบ / สถานที่") + "</th><th>" + L("Status", "สถานะ") + "</th><th>" + L("Total", "สะสม") + "</th></tr></thead><tbody>" + rows.join("") + "</tbody></table>" +
      (st.unscheduled > 0.001 && st.used + st.planned > 0 ? '<p class="rp-small">' + L(A.hrs(st.unscheduled) + " still to be booked.", "ยังเหลือ " + A.hrs(st.unscheduled) + " ที่รอนัดเพิ่ม") + "</p>" : "") +
      '<p class="rp-small">' + L("Need a change? Send a request in the DeepDistrict portal or contact us — every change is confirmed by DeepDistrict.", "ต้องการเปลี่ยนแปลง? ส่งคำขอผ่านระบบ DeepDistrict หรือติดต่อเรา ทุกการเปลี่ยนแปลงจะได้รับการยืนยันจาก DeepDistrict") + "</p>";
  }
  A.scheduleHTML = function (e, from, asOf) {
    var sub = from ? L("Remaining lessons from " + A.fmtDate(from), "คาบเรียนที่เหลือ ตั้งแต่ " + A.fmtDate(from)) : L("Full schedule from the first lesson", "ตารางเรียนทั้งหมด ตั้งแต่คาบแรก");
    return '<article class="report doc" id="report">' + head(L("Learning schedule", "ตารางเรียน"), sub, "SC-" + e.id.slice(-6).toUpperCase(), A.today()) + learnerBlock(e) + scheduleSection(e, from, asOf) + foot(A.today()) + "</article>";
  };
  A.feeNoticeSection = function (e) {
    var st = A.stats(e), o = A.db.org;
    return "<h2>" + L("Fees", "ค่าเรียน") + '</h2><table class="rp-tbl doc-items"><tbody><tr><td>' + esc(A.courseName(e.courseCode)) + " · " + A.num(st.total) + " " + L("hours", "ชั่วโมง") + (e.rate ? " × " + A.money(e.rate) : "") + "</td><td>" + A.money((+e.hours || 0) * (+e.rate || 0)) + "</td></tr>" +
      (+e.discount ? "<tr><td>" + L("Discount", "ส่วนลด") + "</td><td>−" + A.money(e.discount) + "</td></tr>" : "") +
      "<tr><th>" + L("Course fee", "ค่าเรียนทั้งหมด") + "</th><th>" + A.money(st.fee) + "</th></tr><tr><td>" + L("Paid", "ชำระแล้ว") + "</td><td>" + A.money(st.paid) + '</td></tr><tr class="doc-due"><th>' + L("Balance due", "ยอดคงค้าง") + "</th><th>" + A.money(Math.max(0, st.balance)) + "</th></tr></tbody></table>" +
      (st.balance > 0.009 ? A.bankBlockHTML() + (o.paymentInfo ? '<p class="doc-pay"><b>' + L("How to pay: ", "ช่องทางการชำระเงิน: ") + "</b>" + esc(o.paymentInfo).replace(/\n/g, "<br>") + "</p>" : "") : "");
  };
  /* Everything a parent needs after enrolling: schedule + fees (+ receipts) in one document */
  A.enrolmentPackHTML = function (e, ver) {
    var pays = A.paymentsOf(e.id), full = ver !== "summary";
    return '<article class="report doc" id="report">' + head(L("Enrolment confirmation", "ยืนยันการลงทะเบียนเรียน"), L("Thank you for enrolling. Below are the lesson schedule and fees.", "ขอบคุณที่ลงทะเบียนเรียน รายละเอียดตารางเรียนและค่าเรียนมีดังนี้"), "EN-" + e.id.slice(-6).toUpperCase(), A.today()) +
      learnerBlock(e) + (e.goal ? '<p class="rp-goal"><b>' + L("Goal: ", "เป้าหมาย: ") + "</b>" + esc(e.goal) + "</p>" : "") +
      "<h2>" + L("Lesson schedule", "ตารางเรียน") + "</h2>" + A.docTimeline(e) + (full ? scheduleSection(e) : packKeyDates(e)) + A.feeNoticeSection(e) +
      (full && pays.length ? "<h2>" + L("Receipts", "ใบเสร็จรับเงิน") + '</h2><table class="rp-tbl"><thead><tr><th>' + L("No.", "เลขที่") + "</th><th>" + L("Date", "วันที่") + "</th><th>" + L("Method", "ช่องทาง") + "</th><th>" + L("Amount", "จำนวนเงิน") + "</th></tr></thead><tbody>" +
        pays.map(function (p) { return "<tr><td>" + esc(p.ref || "") + "</td><td>" + esc(A.fmtDate(p.date)) + "</td><td>" + esc(A.methodName(p.method)) + "</td><td>" + A.money(p.amount) + "</td></tr>"; }).join("") + "</tbody></table>" : "") +
      foot(A.today()) + "</article>";
  };

  /* ------------------------------------------------------------ exporters */
  A.canvasOf = function (el) {
    if (!window.html2canvas) return Promise.reject(new Error(L("Export library missing (admin/vendor).", "ไม่พบไลบรารีสำหรับส่งออก (admin/vendor)")));
    document.body.classList.add("is-exporting");
    return document.fonts.ready.then(function () {
      return html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false,
        ignoreElements: function (n) { return (n.classList && n.classList.contains("no-export")) || (location.protocol === "file:" && (n.tagName === "IMG" || n.tagName === "image")); } });
    }).finally(function () { document.body.classList.remove("is-exporting"); });
  };
  A.pngBlob = function (el) { return A.canvasOf(el).then(function (c) { return new Promise(function (res) { c.toBlob(res, "image/png"); }); }); };
  A.pdfBlob = function (el) {
    return A.canvasOf(el).then(function (c) {
      var wide = el.classList.contains("report--wide");
      var pdf = new window.jspdf.jsPDF({ orientation: wide ? "landscape" : "portrait", unit: "mm", format: "a4" });
      var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 10;
      var iw = pw - m * 2, scale = iw / c.width, pageH = Math.floor((ph - m * 2) / scale);
      // break pages between rows / blocks, never through a line of text
      var k = c.width / Math.max(1, el.getBoundingClientRect().width), top0 = el.getBoundingClientRect().top;
      var cuts = A.$$("tr, section, .doc-sign, .rp-foot, p, li, dl > div, .s2-two, .s2-stats", el).map(function (n) { return Math.round((n.getBoundingClientRect().bottom - top0) * k); })
        .filter(function (v) { return v > 0 && v < c.height; }).sort(function (a, b) { return a - b; });
      for (var y = 0, page = 0, h; y < c.height; y += h, page++) {
        h = Math.min(pageH, c.height - y);
        if (y + h < c.height) { var best = cuts.filter(function (v) { return v > y + pageH * 0.6 && v <= y + pageH; }).pop(); if (best) h = best - y; }
        var part = document.createElement("canvas");
        part.width = c.width; part.height = h;
        part.getContext("2d").drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
        if (page) pdf.addPage();
        pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", m, m, iw, h * scale);
      }
      var n = pdf.internal.getNumberOfPages();
      if (n > 1) for (var i = 1; i <= n; i++) { pdf.setPage(i); pdf.setFontSize(7.5); pdf.setTextColor(120); pdf.text("DeepDistrict.si  ·  " + i + " / " + n, pw - m, ph - 4, { align: "right" }); }
      return pdf.output("blob");
    });
  };
  function b64(blob) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1]); }; r.readAsDataURL(blob); }); }
  function fail(e) { if (e) A.toast(L("Export failed: ", "ส่งออกไม่สำเร็จ: ") + (e.message || e), "err"); }

  /* Email a document. Uses the server's SMTP settings; otherwise shares or downloads + opens the mail app. */
  A.emailDoc = function (el, base, opts) {
    opts = opts || {};
    A.form({
      title: L("Send by email", "ส่งทางอีเมล"),
      submit: L("Send", "ส่ง"),
      fields: [
        { name: "to", label: L("To (comma-separated)", "ถึง (คั่นด้วยเครื่องหมายจุลภาค)"), value: (opts.to || []).filter(Boolean).join(", "), required: true, full: true },
        { name: "subject", label: L("Subject", "หัวเรื่อง"), value: opts.subject || base, required: true, full: true },
        { name: "text", label: L("Message", "ข้อความ"), type: "textarea", full: true, value: opts.text || L("Dear parent / learner,\n\nPlease find the document attached.\n\nBest regards,\n", "เรียน ผู้ปกครอง / ผู้เรียน\n\nส่งเอกสารตามไฟล์แนบ\n\nขอแสดงความนับถือ\n") + A.db.org.name },
        { name: "format", label: L("Attach as", "แนบเป็น"), type: "select", value: "pdf", options: [["pdf", "PDF"], ["png", L("Image (PNG)", "รูปภาพ (PNG)")], ["both", "PDF + PNG"]] }
      ],
      validate: function (v) { if (!v.to.split(",").some(function (t) { return /@/.test(t); })) return L("Enter at least one email address.", "กรุณาใส่อีเมลอย่างน้อย 1 รายการ"); },
      onSave: function (v) {
        var to = v.to.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
        var jobs = [];
        if (v.format !== "png") jobs.push(A.pdfBlob(el).then(function (b) { return { filename: base + ".pdf", mime: "application/pdf", blob: b }; }));
        if (v.format !== "pdf") jobs.push(A.pngBlob(el).then(function (b) { return { filename: base + ".png", mime: "image/png", blob: b }; }));
        A.toast(L("Preparing…", "กำลังเตรียมไฟล์…"));
        return Promise.all(jobs).then(function (files) {
          return A.api("GET", "smtp").then(function (cfg) {
            if (!cfg.configured) return shareFallback(files, to, v);
            return Promise.all(files.map(function (f) { return b64(f.blob).then(function (d) { return { filename: f.filename, mime: f.mime, data: d }; }); }))
              .then(function (att) { return A.api("POST", "email", { to: to, subject: v.subject, text: v.text, attachments: att }); })
              .then(function () { A.toast(L("Email sent to ", "ส่งอีเมลถึง ") + to.join(", ")); });
          });
        }).catch(function (e) { A.toast(L("Not sent: ", "ส่งไม่สำเร็จ: ") + e.message, "err"); return false; });
      }
    });
  };
  function shareFallback(files, to, v) {
    var fl = files.map(function (f) { return new File([f.blob], f.filename, { type: f.mime }); });
    if (navigator.canShare && navigator.canShare({ files: fl })) {
      return navigator.share({ files: fl, title: v.subject, text: v.text }).catch(function () {});
    }
    files.forEach(function (f) { A.download(f.filename, f.blob); });
    location.href = "mailto:" + encodeURIComponent(to.join(",")) + "?subject=" + encodeURIComponent(v.subject) + "&body=" + encodeURIComponent(v.text + "\n\n(" + L("attach: ", "แนบไฟล์: ") + files.map(function (f) { return f.filename; }).join(", ") + ")");
    A.toast(L("Email is not set up on the server, so the file was downloaded and your mail app opened — please attach it.", "ยังไม่ได้ตั้งค่าอีเมลบนเซิร์ฟเวอร์ ระบบจึงดาวน์โหลดไฟล์และเปิดแอปอีเมลให้ กรุณาแนบไฟล์ก่อนส่ง"), "warn");
  }
  A.docExport = function (kind, el, base, emailOpts) {
    el = el || $("#report");
    if (!el) return;
    if (kind === "pdf") return A.pdfBlob(el).then(function (b) { A.download(base + ".pdf", b); A.logAct("Exported " + base + ".pdf"); A.save(); }).catch(fail);
    if (kind === "png") return A.pngBlob(el).then(function (b) { A.download(base + ".png", b); }).catch(fail);
    if (kind === "print") return window.print();
    if (kind === "email") return A.emailDoc(el, base, emailOpts);
    if (kind === "text") {
      var txt = A.brandText(emailOpts && emailOpts.text ? emailOpts.text() : el.innerText);
      A.download(base + ".txt", txt, "text/plain;charset=utf-8");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { A.toast(L("Text saved and copied — paste it into LINE or an email.", "บันทึกไฟล์ข้อความและคัดลอกแล้ว — วางใน LINE หรืออีเมลได้เลย")); }).catch(function () {});
    }
  };
  A.exportBar = function (extra) {
    return '<div class="btnrow export"><span class="muted">' + L("Export:", "ส่งออก:") + '</span><button class="btn btn--primary" data-doc="pdf">PDF</button><button class="btn" data-doc="png">' + L("Image (PNG)", "รูปภาพ (PNG)") + "</button>" + (extra || "") +
      '<button class="btn" data-doc="print">' + L("Print", "พิมพ์") + "</button>" + '<button class="btn" data-doc="text">' + L("Text", "ข้อความ") + "</button>" + (A.isStaff() ? '<button class="btn" data-doc="email">✉ ' + L("Email", "ส่งอีเมล") + "</button>" : "") + "</div>";
  };

  /* Full-screen document viewer used for receipts, schedules and enrolment packs */
  A.showDoc = function (html, base, emailOpts) {
    var dlg = document.createElement("dialog"); dlg.className = "docview";
    var vers0 = emailOpts && emailOpts.version;     // documents with a summary and a full version
    var docLang = (function () { try { return localStorage.getItem("dd-doc-lang") || A.lang; } catch (e) { return A.lang; } })();
    // the document is written in the language chosen here (Thai or English), whatever the language of the screen
    var vers = vers0 && function (v) { var old = A.lang; A.lang = docLang; A._docLang = docLang; try { return vers0(v); } finally { A.lang = old; A._docLang = ""; } };
    if (vers) { emailOpts.ver = emailOpts.ver || "full"; html = vers(emailOpts.ver); }
    var verBar = vers ? '<div class="doc-ver" role="group" aria-label="Version"><button type="button" data-ver="summary">' + L("Summary", "แบบสรุป") + '</button><button type="button" data-ver="full">' + L("Full", "แบบเต็ม") + "</button></div>" +
      '<div class="doc-ver" role="group" aria-label="' + esc(L("Language of the document", "ภาษาของเอกสาร")) + '"><button type="button" data-doclang="th">ไทย</button><button type="button" data-doclang="en">English</button></div>' : "";
    dlg.innerHTML = '<div class="docview__bar">' + verBar + A.exportBar() + '<button type="button" class="btn" data-x>' + L("Close", "ปิด") + "</button></div>" + '<div class="docview__body">' + html + "</div>";
    function markVer() {
      Array.prototype.forEach.call(dlg.querySelectorAll("[data-ver]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-ver") === emailOpts.ver)); });
      Array.prototype.forEach.call(dlg.querySelectorAll("[data-doclang]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-doclang") === docLang)); });
    }
    if (vers) markVer();
    document.body.appendChild(dlg);
    var prevReport = document.getElementById("report"); if (prevReport && !dlg.contains(prevReport)) prevReport.id = "report-page";
    function close() { dlg.close(); dlg.remove(); var r = document.getElementById("report-page"); if (r) r.id = "report"; document.body.classList.remove("printing-doc"); }
    dlg.querySelector("[data-x]").addEventListener("click", close);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (ev) {
      var v = ev.target.closest("[data-ver]");
      if (v && vers) { emailOpts.ver = v.getAttribute("data-ver"); dlg.querySelector(".docview__body").innerHTML = vers(emailOpts.ver); markVer(); return; }
      var lg = ev.target.closest("[data-doclang]");
      if (lg && vers) { docLang = lg.getAttribute("data-doclang"); try { localStorage.setItem("dd-doc-lang", docLang); } catch (e) {} dlg.querySelector(".docview__body").innerHTML = vers(emailOpts.ver); markVer(); return; }
      var b = ev.target.closest("[data-doc]"); if (!b) return;
      var kind = b.getAttribute("data-doc");
      if (kind === "print") document.body.classList.add("printing-doc");
      A.docExport(kind, dlg.querySelector("#report"), base + (vers ? "-" + emailOpts.ver : ""), emailOpts);
    });
    dlg.showModal();
  };
  A.guardianEmails = function (e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId);
    return [g && g.email, stu.email].filter(Boolean);
  };
  A.openReceipt = function (p) {
    var e = A.byId("enrolments", p.enrolmentId) || {};
    A.showDoc(A.receiptHTML(p), "receipt-" + (p.ref || p.id), { to: e.id ? A.guardianEmails(e) : [], subject: L("Receipt ", "ใบเสร็จรับเงิน ") + (p.ref || "") + " · " + A.db.org.name });
  };
  A.openSchedule = function (e, from, asOf, ver) {
    var opts = { to: A.guardianEmails(e), subject: L("Learning schedule · ", "ตารางเรียน · ") + A.courseName(e.courseCode), ver: ver || "full",
      version: function (v) { return A.scheduleReportHTML(e, from, asOf, v); },
      text: function () { return A.scheduleReportText(e, from, asOf, opts.ver); } };
    A.showDoc("", "schedule-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode + (from ? "-from-" + from : ""), opts);
  };
  A.openPack = function (e, ver) {
    var opts = { to: A.guardianEmails(e), subject: L("Enrolment confirmation · ", "ยืนยันการลงทะเบียนเรียน · ") + A.courseName(e.courseCode), ver: ver || "full",
      version: function (v) { return A.enrolmentPackHTML(e, v); } };
    A.showDoc("", "enrolment-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode, opts);
  };

  /* ------------------------------------------------------------ payment notice (course renewal)
     A courteous note to the parent with the amount, the new round and the bank account to transfer to. */
  A.BANK = { bank: "TTB (ทีเอ็มบีธนชาต)", bankEn: "TTB (TMBThanachart Bank)", name: "กอบชัย นิยมธรรม", no: "092-2-31183-2" };
  A.bankOf = function () {
    var o = A.db.org || {}, own = o.bankName && o.bankName !== A.BANK.bank;
    return { bank: o.bankName || A.BANK.bank, bankEn: own ? o.bankName : A.BANK.bankEn, name: o.bankAccName || A.BANK.name, no: o.bankNo || A.BANK.no };
  };
  A.bankBlockHTML = function () {
    var b = A.bankOf();
    return '<div class="pn-bank"><p class="pn-bank__h">' + L("Please transfer to", "กรุณาโอนเข้าบัญชี") + "</p>" +
      "<dl><div><dt>" + L("Bank", "ธนาคาร") + "</dt><dd>" + esc(L(b.bankEn, b.bank)) + "</dd></div>" +
      "<div><dt>" + L("Account name", "ชื่อบัญชี") + "</dt><dd>" + esc(b.name) + "</dd></div>" +
      '<div><dt>' + L("Account no.", "เลขที่บัญชี") + '</dt><dd class="pn-bank__no">' + esc(b.no) + "</dd></div></dl></div>";
  };
  function roundInfo(e) {
    var ls = A.sessionsOf(e.id).filter(function (s) { return s.status !== "cancelled"; });
    var d = function (x) { return A.fmtDate(x, { day: "numeric", month: "short", year: "numeric" }); };
    var today = A.today(), live = ls.filter(function (s) { return s.status !== "rescheduled"; });
    var taught = live.filter(function (s) { return A.counts(s) || (s.status === "scheduled" && s.date < today); });
    var next = live.filter(function (s) { return s.status === "scheduled" && s.date >= today; })[0];
    var started = !!(live.length && live[0].date < today);
    var dueBy = !started ? (live.length ? live[0].date : "") : next ? next.date : A.addDays(today, 3);
    return { n: live.length, first: live.length ? live[0].date : e.start, last: live.length ? live[live.length - 1].date : "", d: d,
             started: started, taught: taught, next: next, dueBy: dueBy };
  }
  /* renew: next round of the same course · returning: a learner we know, in a new course · new: first course with us */
  function noticeKind(e) {
    if (e.renewOf) return "renew";
    var others = A.db.enrolments.filter(function (x) { return x.id !== e.id && x.studentId === e.studentId && !x.example && (x.start || "") <= (e.start || "9999"); });
    if (others.some(function (x) { return x.courseCode === e.courseCode; })) return "renew";
    return others.length ? "returning" : "new";
  }
  A.noticeKind = noticeKind;
  function noticeWords(e, who) {
    var k = noticeKind(e), c = A.courseName(e.courseCode), kid = who.kid;
    if (k === "renew") return { k: k, titleEn: "Payment notice · course renewal", titleTh: "แจ้งชำระค่าเรียน · ต่อคอร์ส", roundEn: "New round", roundTh: "รอบเรียนใหม่", itemEn: "next round", itemTh: "รอบใหม่", beforeEn: " before the first lesson on ", beforeTh: " ก่อนวันเริ่มเรียนรอบใหม่ (",
      en: "Thank you very much for your continued trust in DeepDistrict" + (kid ? " to look after " + kid + "'s learning" : "") + ". We are delighted to continue with the next round of ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " มาโดยตลอด ทางเรายินดีเป็นอย่างยิ่งที่ได้ดูแลน้องต่อในคอร์ส ", thEnd: " รอบใหม่" };
    var base = { k: k, titleEn: "Payment notice · new course", titleTh: "แจ้งชำระค่าเรียน · คอร์สใหม่", roundEn: "Course dates", roundTh: "ช่วงเวลาเรียน", itemEn: "course", itemTh: "คอร์สเรียน", beforeEn: " before the first lesson on ", beforeTh: " ก่อนวันเริ่มเรียน (", thEnd: "" };
    if (k === "returning") return Object.assign(base, {
      en: "Thank you very much for your continued trust in DeepDistrict" + (kid ? " to look after " + kid + "'s learning" : "") + ". We are delighted to welcome " + (kid || "your child") + " to a new course, ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " มาโดยตลอด ทางเรายินดีเป็นอย่างยิ่งที่ได้ดูแลน้องต่อในคอร์สใหม่ " });
    return Object.assign(base, {
      en: "Thank you very much for choosing DeepDistrict" + (kid ? " for " + kid + "'s learning" : "") + ". We are delighted to welcome " + (kid || "your child") + " to ",
      th: "ขอขอบพระคุณเป็นอย่างสูงที่ไว้วางใจให้ DeepDistrict ได้ดูแลการเรียนของน้อง" + kid + " ทางเรายินดีเป็นอย่างยิ่งที่ได้ต้อนรับน้องเข้าสู่คอร์ส " });
  }
  function addressee(e) {
    var stu = A.byId("users", e.studentId) || {}, g = stu.guardianId && A.byId("users", stu.guardianId), kid = stu.nick || stu.name || "";
    return { kid: kid, th: g ? "คุณ" + g.name : "ผู้ปกครองของน้อง" + kid, en: g ? g.name : "Parent of " + kid };
  }
  A.paymentNoticeHTML = function (e) {
    var st = A.stats(e), r = roundInfo(e), who = addressee(e), due = Math.max(0, st.balance);
    var when = r.first ? r.d(r.first) + (r.last && r.last !== r.first ? " – " + r.d(r.last) : "") : "";
    var fee = e.fee == null || e.feeTBD, w = noticeWords(e, who);
    return '<article class="report doc pn pn--' + w.k + '" id="report">' +
      head(L(w.titleEn, w.titleTh), "", "PN-" + e.id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase(), A.today()) +
      '<div class="pn-msg"><p>' + L("Dear " + esc(who.en) + ",", "เรียน " + esc(who.th)) + "</p>" +
      "<p>" + L(esc(w.en) + "<b>" + esc(A.courseName(e.courseCode)) + "</b>.", esc(w.th) + "<b>" + esc(A.courseName(e.courseCode)) + "</b>" + w.thEnd) + "</p>" +
      "<p>" + (fee ? L("We will confirm the course fee for this round with you shortly.", "ทางเราจะแจ้งยืนยันค่าเรียนของรอบนี้ให้ทราบอีกครั้งในเร็ว ๆ นี้")
        : due > 0.009 ? (r.started && r.taught.length ? L(who.kid ? esc(who.kid) + " has already joined " + r.taught.length + " lesson(s) of this round (" + esc(r.taught.map(function (x) { return r.d(x.date); }).join(", ")) + "). " : "",
              "น้อง" + esc(who.kid) + "เริ่มเรียนรอบนี้แล้ว " + r.taught.length + " ครั้ง (" + esc(r.taught.map(function (x) { return r.d(x.date); }).join(", ")) + ") ") : "") +
          L("May we kindly ask you to settle the course fee of <b>" + A.money(due) + "</b>" + (r.dueBy ? (r.started ? (r.next ? " before the next lesson on " : " by ") : w.beforeEn) + esc(r.d(r.dueBy)) : "") + ", using the bank account below.",
            "จึงใคร่ขอความกรุณาชำระค่าเรียนจำนวน <b>" + A.money(due) + "</b>" + (r.dueBy ? (r.started ? (r.next ? " ก่อนคาบเรียนถัดไป (" : " ภายในวันที่ (") : w.beforeTh) + esc(r.d(r.dueBy)) + ")" : "") + " ผ่านบัญชีธนาคารด้านล่างนี้")
        : L("The fee for this round has been paid in full — thank you.", "ค่าเรียนของรอบนี้ชำระครบเรียบร้อยแล้ว ขอบพระคุณมากค่ะ/ครับ")) + "</p></div>" +
      learnerBlock(e) +
      '<dl class="rp-meta rp-meta--small"><div><dt>' + L(w.roundEn, w.roundTh) + "</dt><dd>" + esc(when || "–") + "</dd></div>" +
      "<div><dt>" + L("Lessons", "จำนวนครั้ง") + "</dt><dd>" + r.n + L(" lessons · ", " ครั้ง · ") + A.num(st.total) + " " + L("hours", "ชั่วโมง") + "</dd></div>" +
      (e.pattern && e.pattern.length ? "<div><dt>" + L("Regular time", "วันเวลาเรียน") + "</dt><dd>" + esc(A.patternText(e.pattern)) + "</dd></div>" : "") + "</dl>" +
      (fee ? "" : '<table class="rp-tbl doc-items"><tbody><tr><td>' + esc(A.courseName(e.courseCode)) + " · " + L(w.itemEn, w.itemTh) + " · " + A.num(st.total) + " " + L("hours", "ชั่วโมง") + "</td><td>" + A.money(st.fee + (+e.discount || 0)) + "</td></tr>" +
        (+e.discount ? "<tr><td>" + L("Discount", "ส่วนลด") + "</td><td>−" + A.money(e.discount) + "</td></tr>" : "") +
        (st.paid > 0.009 ? "<tr><td>" + L("Paid", "ชำระแล้ว") + "</td><td>−" + A.money(st.paid) + "</td></tr>" : "") +
        '<tr class="doc-due"><th>' + L("Amount to pay", "ยอดที่ต้องชำระ") + "</th><th>" + A.money(due) + "</th></tr></tbody></table>" +
        (due > 0.009 ? '<p class="doc-words">(' + esc(A.bahtText(due)) + ")</p>" : "")) +
      (fee || due > 0.009 ? A.bankBlockHTML() : "") +
      '<div class="pn-msg pn-msg--small">' +
      (due > 0.009 || fee ? "<p>" + L("Once transferred, please send us the transfer slip by LINE or email — we will issue the receipt right away.", "เมื่อโอนเรียบร้อยแล้ว รบกวนส่งสลิปการโอนกลับมาทาง LINE หรืออีเมล เพื่อให้ทางเราออกใบเสร็จรับเงินให้ทันที") + "</p>" +
        "<p>" + L("If you have already paid, please accept our apologies and disregard this notice.", "หากท่านชำระเรียบร้อยแล้ว ต้องขออภัยมา ณ ที่นี้ และขอบพระคุณในความกรุณาค่ะ/ครับ") + "</p>" : "") +
      "<p>" + L("With sincere thanks,", "ด้วยความเคารพและขอบพระคุณอย่างสูง") + "<br>" + esc(A.db.org.name) + "</p></div>" +
      foot(A.today()) + "</article>";
  };
  A.paymentNoticeText = function (e) {
    var st = A.stats(e), r = roundInfo(e), who = addressee(e), b = A.bankOf(), due = Math.max(0, st.balance), fee = e.fee == null || e.feeTBD, w = noticeWords(e, who);
    var when = r.first ? r.d(r.first) + (r.last && r.last !== r.first ? " – " + r.d(r.last) : "") : "";
    var lines = [L("Dear " + who.en + ",", "เรียน " + who.th), "",
      L(w.en + A.courseName(e.courseCode) + ".", w.th + A.courseName(e.courseCode) + w.thEnd), "",
      L(w.roundEn + ": ", w.roundTh + ": ") + (when || "–"),
      L("Lessons: ", "จำนวน: ") + r.n + L(" lessons · ", " ครั้ง · ") + A.num(st.total) + " " + L("hours", "ชั่วโมง")];
    if (e.pattern && e.pattern.length) lines.push(L("Regular time: ", "วันเวลาเรียน: ") + A.patternText(e.pattern));
    lines.push("");
    if (fee) lines.push(L("We will confirm the course fee for this round with you shortly.", "ทางเราจะแจ้งยืนยันค่าเรียนของรอบนี้ให้ทราบอีกครั้งในเร็ว ๆ นี้"));
    else if (due > 0.009) {
      if (r.started && r.taught.length) lines.push(L("Lessons already taught in this round: " + r.taught.length + " (" + r.taught.map(function (x) { return r.d(x.date); }).join(", ") + ")", "เรียนรอบนี้ไปแล้ว " + r.taught.length + " ครั้ง (" + r.taught.map(function (x) { return r.d(x.date); }).join(", ") + ")"));
      lines.push(L("Amount to pay: " + A.money(due) + (r.dueBy ? (r.started ? (r.next ? " (before the next lesson, " : " (by ") : " (before the first lesson, ") + r.d(r.dueBy) + ")" : ""),
                   "ยอดที่ต้องชำระ: " + A.money(due) + (r.dueBy ? (r.started ? (r.next ? " (ก่อนคาบเรียนถัดไป " : " (ภายใน ") : (w.k === "renew" ? " (ก่อนวันเริ่มเรียนรอบใหม่ " : " (ก่อนวันเริ่มเรียน ")) + r.d(r.dueBy) + ")" : "")));
    }
    else lines.push(L("The fee for this round has been paid in full — thank you.", "ค่าเรียนของรอบนี้ชำระครบเรียบร้อยแล้ว ขอบพระคุณมากค่ะ/ครับ"));
    if (fee || due > 0.009) lines.push("", L("Please transfer to", "กรุณาโอนเข้าบัญชี"), L("Bank: ", "ธนาคาร: ") + L(b.bankEn, b.bank), L("Account name: ", "ชื่อบัญชี: ") + b.name, L("Account no.: ", "เลขที่บัญชี: ") + b.no, "",
      L("Once transferred, please send us the transfer slip by LINE or email — we will issue the receipt right away.", "เมื่อโอนเรียบร้อยแล้ว รบกวนส่งสลิปการโอนกลับมาทาง LINE หรืออีเมล เพื่อให้ทางเราออกใบเสร็จรับเงินให้ทันที"),
      L("If you have already paid, please accept our apologies and disregard this message.", "หากท่านชำระเรียบร้อยแล้ว ต้องขออภัยมา ณ ที่นี้ค่ะ/ครับ"));
    lines.push("", L("With sincere thanks,", "ด้วยความเคารพและขอบพระคุณอย่างสูง"), A.db.org.name);
    return lines.join("\n");
  };
  A.openPaymentNotice = function (e) {
    A.showDoc(A.paymentNoticeHTML(e), "payment-notice-" + A.slug(A.userName(e.studentId)) + "-" + e.courseCode,
      { to: A.guardianEmails(e), subject: L("Payment notice · ", "แจ้งชำระค่าเรียน · ") + A.courseName(e.courseCode) + " · " + A.db.org.name, text: function () { return A.paymentNoticeText(e); } });
  };

  var prev = A.onAct;
  A.onAct = function (act, b, ev) {
    var id = b.getAttribute("data-id");
    if (act === "doc-receipt") return A.openReceipt(A.byId("payments", id));
    if (act === "doc-schedule") return A.openSchedule(A.byId("enrolments", b.getAttribute("data-enr")), b.getAttribute("data-from") === "today" ? A.today() : "", b.getAttribute("data-asof") || "", b.getAttribute("data-ver") || "");
    if (act === "doc-pack") return A.openPack(A.byId("enrolments", b.getAttribute("data-enr")), b.getAttribute("data-ver") || "");
    if (act === "doc-paynotice") return A.openPaymentNotice(A.byId("enrolments", b.getAttribute("data-enr")));
    if (act === "smtp") return A.api("GET", "smtp").then(function (c) {
      A.form({
        title: L("Email settings (SMTP)", "ตั้งค่าอีเมล (SMTP)"),
        intro: L("Use your organisation's mail server or e.g. Gmail / Google Workspace with an app password (smtp.gmail.com, port 587, STARTTLS).", "ใช้เซิร์ฟเวอร์อีเมลขององค์กร หรือ Gmail / Google Workspace ด้วย App Password (smtp.gmail.com พอร์ต 587 แบบ STARTTLS)"),
        fields: [
          { name: "host", label: "SMTP host", value: c.host || "smtp.gmail.com", required: true },
          { name: "port", label: L("Port", "พอร์ต"), type: "number", value: c.port || 587, required: true },
          { name: "security", label: L("Security", "ความปลอดภัย"), type: "select", value: c.security || "starttls", options: [["starttls", "STARTTLS (587)"], ["ssl", "SSL/TLS (465)"], ["none", L("None (local only)", "ไม่มี (ใช้ภายในเท่านั้น)")]] },
          { name: "user", label: L("Username", "ชื่อผู้ใช้"), value: c.user || "" },
          { name: "password", label: L("Password / app password", "รหัสผ่าน / App Password"), type: "password", autocomplete: "new-password", hint: c.configured ? L("Leave empty to keep the saved password.", "เว้นว่างเพื่อใช้รหัสผ่านเดิม") : "" },
          { name: "sender", label: L("Send as (From)", "ชื่อผู้ส่ง (From)"), value: c.sender || ("DeepDistrict <" + (A.db.org.email || "") + ">"), full: true },
          { name: "test", label: L("Send a test email to me after saving", "ส่งอีเมลทดสอบถึงฉันหลังบันทึก"), type: "checkbox", value: true, full: true }
        ],
        onSave: function (v) {
          var test = v.test; delete v.test;
          return A.api("POST", "smtp", v).then(function () {
            if (!test) return A.toast(L("Saved", "บันทึกแล้ว"));
            return A.api("POST", "email", { to: [A.me.email], subject: "DeepDistrict test email", text: "Email from the DeepDistrict back office works." })
              .then(function () { A.toast(L("Saved — test email sent to ", "บันทึกแล้ว — ส่งอีเมลทดสอบถึง ") + A.me.email); });
          }).then(function () { A.route(); }).catch(function (e) { A.toast(e.message, "err"); return false; });
        }
      });
    });
    if (prev) prev(act, b, ev);
  };
})();
