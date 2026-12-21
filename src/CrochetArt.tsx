import { memo, useId } from 'react';

export type PieceShape = 'tote' | 'slouch-tote' | 'flower-tote' | 'hat' | 'cardigan' | 'bunny' | 'frog' | 'pouch' | 'scarf';

// The same artwork is used in the rail, collection and detail view.
// Replace it with a product photograph when the studio has one.
export const CrochetArt = memo(function CrochetArt({ shape, color, accent, weight = 1 }: { shape: PieceShape; color: string; accent?: string; weight?: number }) {
  const id = 'yarn' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const yarn = 'url(#' + id + 'body)';
  const trim = 'url(#' + id + 'trim)';
  const outline = '#513d61';
  const top = { tote: 8, 'slouch-tote': 8, 'flower-tote': 8, hat: 40, cardigan: 34, bunny: 6, frog: 30, pouch: 86, scarf: 30 }[shape];
  const p = (d: string, fill = yarn) => <path d={d} fill={fill} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />;
  return (
    <svg width="200" height="244" viewBox={'0 ' + top + ' 200 244'} role="img" aria-label={'Crochet ' + shape + ' illustration'} className="crochet-art">
      <defs>
        <linearGradient id={id + 'shade'} x1="0" y1="0" x2="1" y2=".35">
          <stop stopColor="#f8e9fa" stopOpacity=".48" />
          <stop offset=".28" stopColor={color} stopOpacity=".2" />
          <stop offset=".72" stopColor={color} stopOpacity=".2" />
          <stop offset="1" stopColor="#3c244e" stopOpacity=".65" />
        </linearGradient>
        <pattern id={id + 'stitch'} width="12" height="10" patternUnits="userSpaceOnUse" patternTransform={`scale(${weight})`}>
          <path d="M-2 2 Q1 0 5 6 Q7 9 11 2 M5 6 Q8 2 11 2 M-2 8 Q1 6 5 12 M10 8 Q13 6 17 12"
            fill="none" stroke="#352044" strokeOpacity=".4" strokeWidth="2.7" strokeLinecap="round" />
          <path d="M-2 1 Q1 -1 5 5 Q7 8 11 1 M-2 7 Q1 5 5 10 M10 7 Q13 5 17 10"
            fill="none" stroke="#fff2fa" strokeOpacity=".63" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M1 2 l2 2 M8 3 l2 -2 M2 8 l2 2" stroke="#fff" strokeOpacity=".48" strokeWidth=".65" />
        </pattern>
        {['body', 'trim'].map((name) => (
          <pattern key={name} id={id + name} width="200" height="244" patternUnits="userSpaceOnUse">
            <rect width="200" height="244" fill={name === 'trim' ? accent || color : color} />
            <rect width="200" height="244" fill={'url(#' + id + 'shade)'} />
            {name === 'trim' && <rect width="200" height="244" fill="#40254c" opacity=".18" />}
            <rect width="200" height="244" fill={'url(#' + id + 'stitch)'} />
          </pattern>
        ))}
      </defs>
      {(shape === 'tote' || shape === 'flower-tote') && <>
        {p('M48 93 C40 51 46 20 73 19 C99 18 112 52 108 92 L95 94 C99 57 90 30 73 31 C56 32 53 59 61 93Z', trim)}
        {p('M81 93 C77 52 86 26 107 26 C133 27 143 58 138 94 L125 93 C130 61 121 37 107 38 C92 39 90 62 94 93Z')}
        {p('M27 91 Q101 103 172 91 L164 199 Q160 214 100 217 Q42 214 35 199Z')}
        {p('M27 91 Q100 102 172 91 L170 104 Q99 116 30 104Z', trim)}
        {p('M35 190 Q99 207 165 190 L164 201 Q156 215 100 218 Q45 215 35 201Z', trim)}
        {shape === 'flower-tote' && [128, 158, 188].flatMap(y => [62, 100, 138].map(x =>
          <g key={x + '-' + y} transform={'translate(' + x + ' ' + y + ')'}>
            {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="0" cy="-6" rx="2.8" ry="5"
              transform={'rotate(' + i * 45 + ')'} fill="#f3dfbc" />)}
            <circle r="3.5" fill="#dca85b" />
          </g>))}
      </>}
      {shape === 'slouch-tote' && <>
        {p('M45 124 C50 67 57 21 78 18 C99 15 114 51 130 119 L117 126 C105 72 94 32 79 32 C68 33 61 75 58 128Z', trim)}
        {p('M78 126 C91 72 101 27 119 25 C139 25 142 69 148 126 L135 130 C130 80 131 39 120 38 C110 39 103 81 93 129Z')}
        {p('M45 110 C48 132 68 163 97 164 C119 164 137 143 145 112 C158 141 170 173 169 193 Q168 211 143 216 Q98 225 47 215 Q29 211 30 192 Q33 152 45 110Z')}
        {p('M32 193 Q86 211 168 194 L166 203 Q158 217 102 220 Q47 218 32 206Z', trim)}
      </>}
      {shape === 'hat' && <>
        {p('M49 124 Q51 75 68 61 Q99 43 132 63 Q148 83 151 124Z')}
        {p('M49 112 Q100 127 150 112 L157 135 Q99 151 43 135Z', trim)}
        {p('M44 129 Q100 144 156 129 L182 156 Q179 170 158 168 Q139 181 121 173 Q100 185 79 174 Q57 181 41 169 Q18 170 17 158Z')}
        {p('M18 156 Q100 180 181 156 L180 163 Q162 174 147 171 Q132 179 116 174 Q99 183 81 175 Q60 181 45 170 Q25 172 18 164Z', trim)}
      </>}
      {shape === 'cardigan' && <>
        {p('M58 53 L79 43 Q100 60 121 43 L143 53 L177 89 L191 164 L163 172 L141 110 L145 205 Q100 218 55 205 L59 110 L37 172 L9 164 L23 89Z')}
        {p('M78 44 Q100 62 122 44 L115 82 L100 111 L86 82Z', trim)}
        {p('M77 45 L88 55 L104 109 L99 207 L86 209 L90 111 L63 62Z')}
        {p('M123 45 L112 55 L97 109 L101 207 L114 209 L110 111 L137 62Z')}
        {p('M10 155 L39 163 L36 174 L8 166Z', trim)}
        {p('M162 163 L190 155 L192 166 L165 174Z', trim)}
        {p('M55 193 Q100 205 145 193 L145 207 Q100 219 55 207Z', trim)}
        {[117, 138, 159, 180].map(y => <circle key={y} cx="104" cy={y} r="3.6" fill="#d6b886" stroke="#745944" />)}
      </>}
      {shape === 'bunny' && <>
        {p('M72 94 C47 61 47 17 62 14 C79 13 88 59 85 91Z')}
        {p('M114 90 C115 53 130 12 146 19 C163 28 143 70 130 98Z')}
        {p('M70 75 C60 49 59 28 64 26 C73 32 79 58 79 77Z', '#d7a4b7')}
        {p('M124 77 C132 45 142 28 146 30 C150 39 137 65 131 81Z', '#d7a4b7')}
        {p('M62 147 Q37 161 45 181 Q57 190 72 172 L130 173 Q147 190 157 181 Q164 162 138 147Z', trim)}
        {p('M66 165 Q53 192 70 204 Q84 212 94 197 Q101 203 108 197 Q122 212 135 202 Q147 189 134 165Z')}
        {p('M49 121 Q51 83 100 82 Q149 82 151 120 Q154 155 122 165 Q99 176 76 164 Q46 154 49 121Z')}
        <g fill="#392746"><ellipse cx="78" cy="124" rx="3.5" ry="4.5" /><ellipse cx="122" cy="124" rx="3.5" ry="4.5" /></g>
        <path d="M94 136 Q100 143 106 136 L100 133Z" fill="#ae738e" />
        <path d="M100 141 v4 q-4 4 -9 0 m9 0 q4 4 9 0" stroke="#65465e" fill="none" strokeWidth="1.5" />
      </>}
      {shape === 'frog' && <>
        {p('M66 138 Q43 151 40 171 Q46 179 55 167 L73 151Z')}
        {p('M134 138 Q157 151 160 171 Q154 179 145 167 L127 151Z')}
        {p('M76 168 L73 197 Q64 205 59 199 Q57 192 64 187 L65 165Z')}
        {p('M124 168 L127 197 Q136 205 141 199 Q143 192 136 187 L135 165Z')}
        {p('M50 137 Q51 93 100 91 Q149 93 150 137 Q151 182 100 186 Q49 182 50 137Z')}
        {p('M54 111 Q50 88 66 85 Q82 83 85 105 L115 105 Q118 83 134 85 Q150 88 146 111Z')}
        {[69, 131].map(x => <g key={x}><circle cx={x} cy="96" r="9" fill="#f3dfbc" />
          <circle cx={x} cy="96" r="4.5" fill="#392746" /></g>)}
        <path d="M76 119 Q100 137 124 119" fill="none" stroke="#739255" strokeWidth="3" strokeLinecap="round" />
      </>}
      {shape === 'pouch' && <>
        {p('M22 101 Q100 89 178 101 L174 173 Q172 190 100 193 Q31 190 26 174Z', trim)}
        {p('M24 105 Q100 96 176 105 L171 174 Q160 187 100 188 Q36 186 29 173Z')}
        {Array.from({ length: 8 }, (_, i) => {
          const x = 34 + (i % 4) * 33;
          const y = 112 + Math.floor(i / 4) * 32;
          return <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <rect width="30" height="29" rx="3" fill={i % 2 ? yarn : trim} stroke="#d7b5d4" strokeWidth="2" />
            <path d="M15 3 L27 14 L15 26 L3 14Z" fill={i % 2 ? trim : yarn} stroke="#ead0de" />
            <circle cx="15" cy="14" r="3.2" fill="#e2b7c2" />
          </g>;
        })}
        {p('M22 100 Q100 90 178 100 L177 109 Q100 99 23 109Z', trim)}
        <path d="M168 103 l10 11 -5 5 -8 -13Z" fill="#c7a276" stroke="#795d45" />
      </>}
      {shape === 'scarf' && <>
        {p('M61 53 Q99 39 139 53 L145 98 L160 195 L127 205 L103 115 L96 204 L57 197 L66 108Z', trim)}
        {p('M58 53 Q100 39 142 53 L138 76 Q100 88 61 76Z')}
        {p('M64 74 Q83 87 104 81 L95 192 Q78 200 55 192Z')}
        {p('M103 81 Q121 83 138 73 L155 184 Q138 194 119 190Z')}
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={'M' + (57 + i * 6) + ' 193 l-2 17 M' + (121 + i * 5) + ' 190 l4 16'} stroke={color} strokeWidth="3.5" strokeLinecap="round" />)}
      </>}
    </svg>
  );
});
