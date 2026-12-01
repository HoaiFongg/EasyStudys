import { SolidDimensions, SolidKind } from './geometry3d';

export interface SolidFormulaEntry {
  labelVi: string;
  labelEn: string;
  formulaTex: string;
  evaluate: (dims: SolidDimensions) => string;
}

export interface DerivationStep {
  titleVi: string;
  titleEn: string;
  explanationVi: string;
  explanationEn: string;
  recommendUnfold?: boolean;
}

export interface SolidCatalogSpec {
  id: SolidKind;
  nameVi: string;
  nameEn: string;
  gradeTagVi: string;
  gradeTagEn: string;
  activeParams: Array<'a' | 'b' | 'h' | 'r'>;
  summaryVi: string;
  summaryEn: string;
  formulas: {
    lateral: SolidFormulaEntry;
    total: SolidFormulaEntry;
    volume: SolidFormulaEntry;
  };
  derivations: DerivationStep[];
  defaultDims: SolidDimensions;
  unfoldNoteVi: string;
  unfoldNoteEn: string;
}

const fmt = (n: number) => Number(n.toFixed(2)).toString();

export const SOLID_CATALOG: SolidCatalogSpec[] = [
  {
    id: 'cube',
    nameVi: 'Hình lập phương',
    nameEn: 'Cube',
    gradeTagVi: 'Lớp 5 & 7',
    gradeTagEn: 'Grades 5 & 7',
    activeParams: ['a'],
    summaryVi: 'Khối đa diện đều gồm 6 mặt đều là hình vuông bằng nhau cạnh $a$, 12 cạnh bằng nhau và 8 đỉnh.',
    summaryEn: 'A regular hexahedron bounded by 6 congruent square faces of side $a$, 12 equal edges, and 8 vertices.',
    defaultDims: { a: 2.6, b: 2.6, h: 2.6, r: 1.5 },
    unfoldNoteVi: 'Trải ra thành 6 hình vuông cạnh $a$ phẳng hoàn toàn!',
    unfoldNoteEn: 'Unfolds cleanly into 6 congruent $a \\times a$ squares!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = 4a^2$',
        evaluate: ({ a }) => `${fmt(4 * a * a)}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = 6a^2$',
        evaluate: ({ a }) => `${fmt(6 * a * a)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = a^3$',
        evaluate: ({ a }) => `${fmt(a * a * a)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Vì sao $S_{xq} = 4a^2$ và $S_{tp} = 6a^2$?',
        titleEn: 'Why are $S_{xq} = 4a^2$ and $S_{tp} = 6a^2$?',
        explanationVi: 'Khi bấm **Trải hình**, ta thấy 4 mặt bên và 2 mặt đáy mở thành 6 hình vuông bằng nhau có diện tích mỗi mặt là $a \\times a = a^2$. Cộng 4 mặt bên được $4a^2$, cộng đủ 6 mặt được $6a^2$.',
        explanationEn: 'When you click **Unfold Net**, all 4 side faces and 2 bases flatten into 6 identical squares, each of area $a^2$. Four lateral squares give $4a^2$, and all six give $6a^2$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Vì sao $V = a^3$?',
        titleEn: 'Why is $V = a^3$?',
        explanationVi: 'Lớp đáy rộng $a \\times a = a^2$ hình lập phương đơn vị $1\\times 1\\times 1$. Xếp chồng đúng $a$ lớp như vậy theo chiều cao ta có $V = a^2 \\times a = a^3$.',
        explanationEn: 'The bottom layer holds $a \\times a = a^2$ unit cubes. Stacking $a$ identical layers vertically gives $V = a^2 \\cdot a = a^3$.',
      },
    ],
  },
  {
    id: 'box',
    nameVi: 'Hình hộp chữ nhật',
    nameEn: 'Rectangular Prism (Cuboid)',
    gradeTagVi: 'Lớp 5 & 7',
    gradeTagEn: 'Grades 5 & 7',
    activeParams: ['a', 'b', 'h'],
    summaryVi: 'Khối gồm 6 mặt là hình chữ nhật với kích thước đáy $a, b$ và chiều cao $h$; các mặt đối song song và bằng nhau.',
    summaryEn: 'A 3D box bounded by 6 rectangular faces with base dimensions $a, b$ and height $h$; opposite faces are congruent.',
    defaultDims: { a: 3.2, b: 2.2, h: 2.4, r: 1.5 },
    unfoldNoteVi: 'Trải ra 3 cặp hình chữ nhật bằng nhau từng đôi một!',
    unfoldNoteEn: 'Unfolds into 3 congruent pairs of rectangles!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = 2(a + b)h$',
        evaluate: ({ a, b, h }) => `${fmt(2 * (a + b) * h)}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = 2(ab + bh + ah)$',
        evaluate: ({ a, b, h }) => `${fmt(2 * (a * b + b * h + a * h))}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = a \\cdot b \\cdot h$',
        evaluate: ({ a, b, h }) => `${fmt(a * b * h)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Nguồn gốc công thức $S_{xq} = 2(a+b)h$',
        titleEn: 'Where does $S_{xq} = 2(a+b)h$ come from?',
        explanationVi: '4 mặt bên gồm 2 hình chữ nhật kích thước $a\\times h$ và 2 hình chữ nhật $b\\times h$: $S_{xq} = 2ah + 2bh = 2(a+b)h = C_{\\text{đáy}} \\cdot h$.',
        explanationEn: 'The 4 side walls form two $a \\times h$ rectangles and two $b \\times h$ rectangles: $S_{xq} = 2ah + 2bh = 2(a+b)h = P_{\\text{base}} \\cdot h$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Vì sao $V = a \\cdot b \\cdot h$?',
        titleEn: 'Why is $V = a \\cdot b \\cdot h$?',
        explanationVi: 'Mỗi lớp ngang phủ kín mặt đáy có diện tích $S_{\\text{đáy}} = a\\cdot b$, nhân với chiều cao $h$ tầng cho ra thể tích $V = S_{\\text{đáy}} \\cdot h = a\\cdot b\\cdot h$.',
        explanationEn: 'One horizontal slice covers base area $a\\cdot b$; multiplying by height $h$ layers yields $V = S_{\\text{base}} \\cdot h = a\\cdot b\\cdot h$.',
      },
    ],
  },
  {
    id: 'tri-prism',
    nameVi: 'Hình lăng trụ đứng tam giác',
    nameEn: 'Triangular Prism',
    gradeTagVi: 'Lớp 7',
    gradeTagEn: 'Grade 7',
    activeParams: ['a', 'b', 'h'],
    summaryVi: 'Hai đáy là hai tam giác bằng nhau song song (cạnh đáy $a$, đường cao đáy $b$), các mặt bên là hình chữ nhật vuông góc với đáy.',
    summaryEn: 'Two congruent parallel triangular bases (base $a$, triangle altitude $b$) connected by 3 perpendicular rectangular lateral faces.',
    defaultDims: { a: 3.0, b: 2.4, h: 2.6, r: 1.5 },
    unfoldNoteVi: '3 mặt chữ nhật mở phẳng nối với 2 đáy tam giác!',
    unfoldNoteEn: '3 rectangular lateral faces unfold alongside 2 triangular bases!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = C_{\\text{đáy}} \\cdot h$',
        evaluate: ({ a, b, h }) => `${fmt((a + 2 * Math.hypot(a * 0.5, b)) * h)}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = S_{xq} + 2S_{\\text{đáy}}$',
        evaluate: ({ a, b, h }) => `${fmt((a + 2 * Math.hypot(a * 0.5, b)) * h + a * b)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = S_{\\text{đáy}} \\cdot h = \\frac{1}{2}a\\cdot b \\cdot h$',
        evaluate: ({ a, b, h }) => `${fmt(0.5 * a * b * h)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Tại sao $S_{xq} = C_{\\text{đáy}} \\cdot h$?',
        titleEn: 'Why is $S_{xq} = P_{\\text{base}} \\cdot h$?',
        explanationVi: 'Khi **Trải hình**, 3 mặt bên có cạnh lần lượt là 3 cạnh của tam giác đáy ($c_1, c_2, c_3$) và cùng chiều cao $h$, ghép lại thành hình chữ nhật rộng $c_1+c_2+c_3 = C_{\\text{đáy}}$, cao $h$.',
        explanationEn: 'Unfolding the prism lays out 3 rectangles of equal height $h$ whose widths match the 3 base edges ($c_1 + c_2 + c_3 = P_{\\text{base}}$).',
        recommendUnfold: true,
      },
      {
        titleVi: 'Liên hệ nửa hình hộp cho $V = S_{\\text{đáy}} \\cdot h$',
        titleEn: 'Half-Box Proof for $V = S_{\\text{base}} \\cdot h$',
        explanationVi: 'Cắt đôi hình hộp chữ nhật theo đường chéo đáy được 2 lăng trụ tam giác bằng nhau: $V = \\frac{1}{2}(a\\cdot b\\cdot h) = (\\frac{1}{2}a\\cdot b)\\cdot h = S_{\\text{đáy}} \\cdot h$.',
        explanationEn: 'Slicing a rectangular box diagonally yields two equal triangular prisms: $V = \\frac{1}{2}(a\\cdot b\\cdot h) = S_{\\text{base}} \\cdot h$.',
      },
    ],
  },
  {
    id: 'square-pyramid',
    nameVi: 'Hình chóp tứ giác đều',
    nameEn: 'Regular Square Pyramid',
    gradeTagVi: 'Lớp 8 & 11',
    gradeTagEn: 'Grades 8 & 11',
    activeParams: ['a', 'h'],
    summaryVi: 'Đáy là hình vuông cạnh $a$, đỉnh $S$ nằm trên đường thẳng vuông góc tại tâm $O$ cách đáy $h$, trung đoạn $d = \\sqrt{(a/2)^2 + h^2}$.',
    summaryEn: 'Square base of side $a$, apex $S$ vertically above base center $O$ at height $h$, slant apothem $d = \\sqrt{(a/2)^2 + h^2}$.',
    defaultDims: { a: 3.0, b: 3.0, h: 2.8, r: 1.5 },
    unfoldNoteVi: 'Bông hoa 4 cánh tam giác cân xung quanh hình vuông đáy!',
    unfoldNoteEn: 'Unfolds into a square base surrounded by 4 congruent isosceles triangles!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = p \\cdot d = 2a\\sqrt{(a/2)^2 + h^2}$',
        evaluate: ({ a, h }) => `${fmt(2 * a * Math.hypot(a * 0.5, h))}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = S_{xq} + a^2$',
        evaluate: ({ a, h }) => `${fmt(2 * a * Math.hypot(a * 0.5, h) + a * a)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h = \\frac{1}{3} a^2 h$',
        evaluate: ({ a, h }) => `${fmt((a * a * h) / 3)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Vì sao $S_{xq} = p \\cdot d$ (nửa chu vi × trung đoạn)?',
        titleEn: 'Why is $S_{xq} = s \\cdot d$ (semiperimeter × slant height)?',
        explanationVi: '4 mặt bên đều là tam giác cân có đáy $a$ và đường cao (trung đoạn) $d$. Tổng diện tích: $4 \\times (\\frac{1}{2}a\\cdot d) = \\frac{4a}{2}\\cdot d = p \\cdot d$.',
        explanationEn: 'Each of the 4 lateral isosceles triangles has base $a$ and height (apothem) $d$: total area $= 4 \\cdot \\frac{1}{2} a d = \\frac{4a}{2} d = s \\cdot d$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Tại sao lại có hệ số $\\frac{1}{3}$ trong $V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$?',
        titleEn: 'Why does $\\frac{1}{3}$ appear in $V = \\frac{1}{3} S_{\\text{base}} \\cdot h$?',
        explanationVi: 'Chia 1 hình lập phương cạnh $a$ bằng 3 đường chéo xuất phát từ 1 đỉnh: ta thu được đúng **3 hình chóp tứ giác** có đáy và chiều cao bằng nhau ($h=a$). Vậy $V_{\\text{chóp}} = \\frac{1}{3} V_{\\text{lập phương}} = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$.',
        explanationEn: 'A cube splits cleanly into **3 congruent square pyramids** meeting at one corner, each having base $a^2$ and height $a$. Hence $V = \\frac{1}{3} S_{\\text{base}} \\cdot h$!',
      },
    ],
  },
  {
    id: 'tri-pyramid',
    nameVi: 'Hình chóp tam giác đều',
    nameEn: 'Regular Triangular Pyramid',
    gradeTagVi: 'Lớp 8 & 11',
    gradeTagEn: 'Grades 8 & 11',
    activeParams: ['a', 'h'],
    summaryVi: 'Đáy là tam giác đều cạnh $a$, ba mặt bên là ba tam giác cân bằng nhau chụm tại đỉnh $S$.',
    summaryEn: 'Equilateral triangle base of side $a$ with 3 congruent isosceles triangular faces meeting at apex $S$.',
    defaultDims: { a: 3.2, b: 3.2, h: 2.7, r: 1.5 },
    unfoldNoteVi: '3 tam giác cân mở bung phẳng quanh tam giác đều đáy!',
    unfoldNoteEn: '3 lateral isosceles triangles unfold flat around the equilateral base!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = p \\cdot d = \\frac{3}{2}a\\cdot d$',
        evaluate: ({ a, h }) => `${fmt(1.5 * a * Math.hypot(a / (2 * Math.sqrt(3)), h))}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = S_{xq} + \\frac{a^2\\sqrt{3}}{4}$',
        evaluate: ({ a, h }) => `${fmt(1.5 * a * Math.hypot(a / (2 * Math.sqrt(3)), h) + (Math.sqrt(3) / 4) * a * a)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h = \\frac{a^2\\sqrt{3}}{12} h$',
        evaluate: ({ a, h }) => `${fmt(((Math.sqrt(3) / 4) * a * a * h) / 3)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Diện tích đáy $S_{\\text{đáy}} = \\frac{a^2\\sqrt{3}}{4}$ & $S_{xq} = p\\cdot d$',
        titleEn: 'Equilateral Base $\\frac{a^2\\sqrt{3}}{4}$ & Lateral Area $s \\cdot d$',
        explanationVi: 'Tam giác đều cạnh $a$ có chiều cao $\\frac{a\\sqrt{3}}{2} \\Rightarrow S_{\\text{đáy}} = \\frac{a^2\\sqrt{3}}{4}$. 3 mặt bên có trung đoạn $d = \\sqrt{r_{\\text{nội tiếp}}^2 + h^2}$ tạo nên $S_{xq} = \\frac{3a}{2}\\cdot d$.',
        explanationEn: 'An equilateral triangle has altitude $\\frac{a\\sqrt{3}}{2}$, so $S_{\\text{base}} = \\frac{a^2\\sqrt{3}}{4}$. Three lateral triangles give $S_{xq} = \\frac{3a}{2}\\cdot d$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Phân tích lăng trụ thành 3 tứ diện bằng nhau',
        titleEn: 'Splitting a Prism into 3 Equal Tetrahedra',
        explanationVi: 'Mọi hình lăng trụ đứng tam giác luôn chia được thành **3 hình chóp tam giác** có thể tích bằng nhau đôi một, nên $V_{\\text{chóp}} = \\frac{1}{3} V_{\\text{lăng trụ}} = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$.',
        explanationEn: 'Any triangular prism divides into **3 equal-volume tetrahedra**, proving $V_{\\text{pyramid}} = \\frac{1}{3} V_{\\text{prism}} = \\frac{1}{3} S_{\\text{base}} \\cdot h$.',
      },
    ],
  },
  {
    id: 'cylinder',
    nameVi: 'Hình trụ tròn xoay',
    nameEn: 'Right Circular Cylinder',
    gradeTagVi: 'Lớp 9 & 12',
    gradeTagEn: 'Grades 9 & 12',
    activeParams: ['r', 'h'],
    summaryVi: 'Sinh ra khi quay hình chữ nhật kích thước $R\\times h$ một vòng quanh trục cố định; gồm 2 đáy tròn bán kính $R$ và mặt xung quanh cong.',
    summaryEn: 'Formed by revolving an $R \\times h$ rectangle around an axis; has 2 circular bases of radius $R$ and a curved lateral shell.',
    defaultDims: { a: 2.5, b: 2.5, h: 2.8, r: 1.35 },
    unfoldNoteVi: 'Mặt xung quanh duỗi thẳng thành hình chữ nhật $2\\pi R \\times h$!',
    unfoldNoteEn: 'Unrolls seamlessly into a $2\\pi R \\times h$ rectangle plus 2 disks!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = 2\\pi R h$',
        evaluate: ({ r, h }) => `${fmt(2 * Math.PI * r * h)}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = 2\\pi R h + 2\\pi R^2$',
        evaluate: ({ r, h }) => `${fmt(2 * Math.PI * r * h + 2 * Math.PI * r * r)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = \\pi R^2 h$',
        evaluate: ({ r, h }) => `${fmt(Math.PI * r * r * h)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Bí mật $S_{xq} = 2\\pi R h$: Cắt dọc một đường sinh!',
        titleEn: 'Secret of $S_{xq} = 2\\pi R h$: Unrolling a Sheet!',
        explanationVi: 'Hãy bấm **Trải hình**! Khi cắt dọc theo 1 đường sinh và trải phẳng, vỏ hình trụ trở thành một **hình chữ nhật** có chiều rộng đúng bằng chu vi hình tròn đáy $C = 2\\pi R$ và chiều cao $h$. Vậy $S_{xq} = 2\\pi R \\cdot h$.',
        explanationEn: 'Click **Unfold Net**! Slicing along one generator unrolls the curved wall into a **rectangle** of width $2\\pi R$ (base circumference) and height $h$. Thus $S_{xq} = 2\\pi R h$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Giới hạn lăng trụ $n$-cạnh cho $V = \\pi R^2 h$',
        titleEn: 'Limiting $n$-gon Prism for $V = \\pi R^2 h$',
        explanationVi: 'Khi tăng số cạnh của lăng trụ đều nội tiếp lên vô cùng ($n\\to\\infty$), diện tích đáy tiến tới $\\pi R^2$, do đó $V = S_{\\text{đáy}} \\cdot h = \\pi R^2 h$.',
        explanationEn: 'As a regular $n$-gon prism gains infinitely many sides, its base area approaches $\\pi R^2$, giving $V = S_{\\text{base}} \\cdot h = \\pi R^2 h$.',
      },
    ],
  },
  {
    id: 'cone',
    nameVi: 'Hình nón tròn xoay',
    nameEn: 'Right Circular Cone',
    gradeTagVi: 'Lớp 9 & 12',
    gradeTagEn: 'Grades 9 & 12',
    activeParams: ['r', 'h'],
    summaryVi: 'Sinh ra khi quay tam giác vuông cạnh $R, h$ quanh trục góc vuông $h$; đường sinh $l = \\sqrt{R^2 + h^2}$.',
    summaryEn: 'Formed by revolving a right triangle $(R, h)$ around leg $h$; slant height $l = \\sqrt{R^2 + h^2}$.',
    defaultDims: { a: 2.5, b: 2.5, h: 2.9, r: 1.45 },
    unfoldNoteVi: 'Vỏ nón bung phẳng thành hình quạt tròn bán kính $l$!',
    unfoldNoteEn: 'Conical shell flattens into a circular sector of radius $l$!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích xung quanh',
        labelEn: 'Lateral Surface Area',
        formulaTex: '$S_{xq} = \\pi R l \\quad (l = \\sqrt{R^2+h^2})$',
        evaluate: ({ r, h }) => `${fmt(Math.PI * r * Math.hypot(r, h))}`,
      },
      total: {
        labelVi: 'Diện tích toàn phần',
        labelEn: 'Total Surface Area',
        formulaTex: '$S_{tp} = \\pi R l + \\pi R^2$',
        evaluate: ({ r, h }) => `${fmt(Math.PI * r * Math.hypot(r, h) + Math.PI * r * r)}`,
      },
      volume: {
        labelVi: 'Thể tích',
        labelEn: 'Volume',
        formulaTex: '$V = \\frac{1}{3} \\pi R^2 h$',
        evaluate: ({ r, h }) => `${fmt((Math.PI * r * r * h) / 3)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Vì sao $S_{xq} = \\pi R l$ (Trải ra hình quạt tròn)?',
        titleEn: 'Why $S_{xq} = \\pi R l$ (Unfolding into a Sector)?',
        explanationVi: 'Khi **Trải hình**, vỏ nón mở ra thành một **hình quạt tròn** bán kính bằng đường sinh $l$, có độ dài cung tròn đúng bằng chu vi đáy $2\\pi R$. Vì tỉ lệ diện tích quạt trên cả hình tròn bán kính $l$ bằng $\\frac{2\\pi R}{2\\pi l} = \\frac{R}{l}$, nên $S_{xq} = \\frac{R}{l} \\cdot \\pi l^2 = \\pi R l$!',
        explanationEn: 'Unfolding opens the shell into a **circular sector** of radius $l$ and arc length $2\\pi R$. Its fraction of a full $\\pi l^2$ disk is $\\frac{2\\pi R}{2\\pi l} = \\frac{R}{l}$, giving $S_{xq} = \\frac{R}{l} \\pi l^2 = \\pi R l$!',
        recommendUnfold: true,
      },
      {
        titleVi: 'Thí nghiệm đong nước & chóp $n$-cạnh: $V = \\frac{1}{3} \\pi R^2 h$',
        titleEn: 'Limiting $n$-gon Pyramid: $V = \\frac{1}{3} \\pi R^2 h$',
        explanationVi: 'Hình nón là giới hạn của hình chóp đều khi số cạnh đáy $n\\to\\infty$: $V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h = \\frac{1}{3}\\pi R^2 h$ (bằng đúng $\\frac{1}{3}$ hình trụ cùng đáy, cùng chiều cao).',
        explanationEn: 'A cone is the limit of a regular $n$-sided pyramid as $n\\to\\infty$: $V = \\frac{1}{3} S_{\\text{base}} \\cdot h = \\frac{1}{3}\\pi R^2 h$ (one-third of the enclosing cylinder).',
      },
    ],
  },
  {
    id: 'sphere',
    nameVi: 'Hình cầu & Mặt cầu',
    nameEn: 'Sphere',
    gradeTagVi: 'Lớp 9 & 12',
    gradeTagEn: 'Grades 9 & 12',
    activeParams: ['r'],
    summaryVi: 'Tập hợp mọi điểm trong không gian cách tâm $O$ một khoảng không đổi (mặt cầu) hay nhỏ hơn hoặc bằng $R$ (khối cầu).',
    summaryEn: 'The set of points in 3D space at distance $R$ (surface) or $\\le R$ (solid ball) from center $O$.',
    defaultDims: { a: 2.5, b: 2.5, h: 2.5, r: 1.8 },
    unfoldNoteVi: 'Bóc 4 múi vỏ cầu để quan sát cấu trúc tâm và bán kính $R$!',
    unfoldNoteEn: 'Peels open 4 spherical gores to reveal the center and radius $R$!',
    formulas: {
      lateral: {
        labelVi: 'Diện tích mặt cầu',
        labelEn: 'Surface Area',
        formulaTex: '$S = 4\\pi R^2$',
        evaluate: ({ r }) => `${fmt(4 * Math.PI * r * r)}`,
      },
      total: {
        labelVi: 'Diện tích thiết diện lớn nhất',
        labelEn: 'Great Circle Area',
        formulaTex: '$S_{\\text{đại viên}} = \\pi R^2$',
        evaluate: ({ r }) => `${fmt(Math.PI * r * r)}`,
      },
      volume: {
        labelVi: 'Thể tích khối cầu',
        labelEn: 'Volume',
        formulaTex: '$V = \\frac{4}{3} \\pi R^3$',
        evaluate: ({ r }) => `${fmt((4 / 3) * Math.PI * r * r * r)}`,
      },
    },
    derivations: [
      {
        titleVi: 'Định lý Archimedes: $S_{\\text{cầu}} = 4\\pi R^2$',
        titleEn: "Archimedes' Theorem: $S_{\\text{sphere}} = 4\\pi R^2$",
        explanationVi: 'Khi đặt mặt cầu bán kính $R$ vừa khít vào trong một hình trụ có chiều cao $2R$ và bán kính $R$, Archimedes chứng minh mọi dải ngang song song đều có diện tích bằng nhau $\\Rightarrow S_{\\text{cầu}} = S_{xq\\text{ trụ}} = 2\\pi R(2R) = 4\\pi R^2$ (gấp đúng 4 lần diện tích 1 hình tròn lớn!).',
        explanationEn: 'Inscribing a sphere inside a cylinder of radius $R$ and height $2R$, Archimedes showed horizontal ring slices preserve area: $S_{\\text{sphere}} = S_{xq\\text{ cyl}} = 2\\pi R(2R) = 4\\pi R^2$.',
        recommendUnfold: true,
      },
      {
        titleVi: 'Chia khối cầu thành vô số hình chóp tâm $O$ cho $V = \\frac{4}{3}\\pi R^3$',
        titleEn: 'Radial Pyramid Decomposition for $V = \\frac{4}{3}\\pi R^3$',
        explanationVi: 'Tưởng tượng mặt cầu gồm vô số mảnh nhỏ $S_i$ nối về tâm $O$ tạo thành vô số hình chóp chiều cao $R$: $V = \\sum \\frac{1}{3} S_i \\cdot R = \\frac{1}{3} S_{\\text{cầu}} \\cdot R = \\frac{1}{3}(4\\pi R^2)R = \\frac{4}{3}\\pi R^3$!',
        explanationEn: 'Partition the surface into tiny patches $S_i$ forming pyramids meeting at center $O$ of height $R$: $V = \\frac{1}{3} S_{\\text{sphere}} \\cdot R = \\frac{1}{3}(4\\pi R^2)R = \\frac{4}{3}\\pi R^3$!',
      },
    ],
  },
];
