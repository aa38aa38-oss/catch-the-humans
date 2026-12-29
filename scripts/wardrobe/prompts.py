# 九套服飾給 Gemini 的提示詞（不寫任何真實人名）。用法：prompts.py <代號> [next|back|walk] → 印出 JSON 字串
# next：同一個對話的下一套；back：戰鬥背面（附 base_BACK）；walk：走路三個方向（附 base_WALKS）
import sys, json
SETS={
 'TRAIN':('a navy-blue railway conductor\'s peaked cap with a red band, a gold cord and a small gold winged badge',
          'a navy-blue railway conductor\'s uniform jacket with a stand-up collar, gold piping and two rows of round gold buttons',
          'the cap, the jacket, and a shiny brass whistle hanging on a red cord loop'),
 'NIGHT':('a white cotton towel twisted into a headband and tied in a knot at the front, with a thin blue stripe',
          'a bright red street-food cook\'s apron with neck strap, one front pocket and a simple yellow flame picture on the chest, with a few brown oil stains',
          'the towel headband, the apron, and a black leather waist pouch with a belt and a gold zip'),
 'SEA':('a glossy yellow fisherman\'s rain hat with a wide brim that is longer at the back',
        'a glossy yellow fisherman\'s raincoat with a dark collar and metal clasps down the front',
        'the rain hat, the raincoat, and a round red-and-white life ring with rope'),
 'BUILD':('a scratched yellow construction hard hat with a front ridge and a chin strap',
          'an open orange high-visibility safety vest with wide silver reflective stripes edged in yellow',
          'the hard hat, the safety vest, and a black walkie-talkie with a stubby antenna'),
 'BOSS':('a very obvious silly comb-over toupee: a shiny mostly bald skin-coloured cap with about eight long thin black strands combed across the top and black hair only at the two sides',
         'an expensive black business suit jacket with white shirt collar and a long red necktie',
         'the comb-over toupee, the suit jacket with tie, and a pair of black sunglasses'),
 'WALK':('a beige cotton bucket sun hat with a chin cord',
         'an open khaki fishing vest covered with many small pockets, zips and rings',
         'the bucket hat, the fishing vest, and a shiny steel vacuum flask with a carrying strap'),
 'FEAST':('a tall puffy white chef\'s hat',
          'a large white dinner napkin tied around the neck like a bib, with a thin red border and one small sauce stain',
          'the chef\'s hat, the napkin bib, and a big red satin rosette corsage with two short red ribbon tails and a gold centre'),
 'TOUR':('a woven yellow straw sun hat with a red ribbon and a small bite missing from the brim',
         'an open short-sleeved blue holiday shirt with big white and orange hibiscus flowers',
         'the straw hat, the holiday shirt, and a small triangular orange tour-guide flag on a short pole'),
 'KING':('a heavy gold king\'s crown with red velvet inside and coloured jewels',
         'a long deep-red velvet royal cape with a wide white fur collar with black spots, fastened by a gold clasp at the neck, hanging behind the body',
         'the crown, the cape, and a shiny gold livestock ear tag with a blank face'),
}
HEAD=('Edit the attached picture. It is a pixel-art sprite sheet: five farm animals in a 3 x 2 grid on a flat green background, and the bottom-right cell is empty. '
 'Keep every animal exactly as it is now: same position, same size, same pose, same face, same colours, same dark outline, same flat green background. Do not move, redraw, rescale or crop them. ')
def prompt(k,first=True):
    hat,cloth,items=SETS[k]
    a=HEAD if first else ('Now do the same edit again, starting from the very first picture I attached (the undressed animals), with a different outfit. Take the previous clothes off completely. '
      'Same rules: every animal keeps exactly the same position, size, pose, face, colours and flat green background. ')
    return (a+f'Only ADD clothes, in the same pixel-art style, with the same dark outline and the same soft shading. All five animals wear the same two pieces, fitted to each body: '
     f'(1) on the head: {hat}. It sits on top of the head and does not cover the eyes; ears, horns and the rooster\'s comb stay visible around it. '
     f'(2) on the body: {cloth}. It covers the chest and shoulders and the back, fits the four-legged body, and leaves the face, the tail and the lower legs bare. '
     f'Nothing else is worn. In the empty bottom-right cell draw these three pieces alone, separate from each other and not worn by anyone: {items}. '
     'No text, no letters, no numbers, no ground shadows, no extra animals. Output one landscape picture with the same layout as the attached one.')
def back(k):
    hat,cloth,_=SETS[k]
    return ('Do the same edit for the back view. The attached picture shows the same five farm animals (undressed) seen from behind, in the same 3 x 2 layout. '
     'Keep every animal exactly as it is in the attached picture: same position, same size, same pose, same face, same colours, same dark outline, same flat green background. Do not move, redraw, rescale, mirror or crop them. '
     f'Only ADD clothes, matching the design you drew before, seen from behind: (1) on the head: {hat}. (2) on the body: {cloth}. It covers the shoulders and most of the back and leaves the face, the rump, the tail and the lower legs bare. '
     'Nothing else is worn. Leave the bottom-right cell empty. No text, no letters, no numbers, no ground shadows, no extra animals. Output one landscape picture with the same layout as the attached one.')
def walk(k):
    hat,cloth,_=SETS[k]
    return ('Now do the same edit again, starting from the 5 x 3 sheet I attached last (the undressed walking animals), with a different outfit. Take the previous clothes off completely. '
     'Keep every animal exactly as it is in the attached picture: same position, same size, same pose, same legs, same face, same colours, same dark outline, same flat green background. Do not move, redraw, rescale, mirror or crop them. '
     'Only ADD clothes, in the same pixel-art style, with the same dark outline and the same soft shading, matching the design you drew before. All fifteen figures wear both pieces, and that includes the sheep and the white rooster in all three rows, fitted to each body and drawn from the correct viewing direction: '
     f'(1) on the head: {hat}, no strap. It sits on top of the head and does not cover the eyes; ears, horns and the rooster\'s comb stay visible around it. '
     f'(2) on the body: {cloth}. It covers the shoulders, the chest and most of the back, fits the four-legged body, and leaves the face, the rump, the tail and the lower legs bare. In the top row you see the back of the hat and the back of the clothes. '
     'Nothing else is worn. No text, no letters, no numbers, no ground shadows, no extra animals or items. Output one landscape picture with the same 5 x 3 layout as the attached one.')
if __name__=='__main__':
    k,how=sys.argv[1],(sys.argv+['first'])[2]
    print(json.dumps(back(k) if how=='back' else walk(k) if how=='walk' else prompt(k,how!='next')))
