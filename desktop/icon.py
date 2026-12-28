# Render the geometric anvil mark into Windows icon sizes.
from PIL import Image,ImageDraw
img=Image.new("RGBA",(256,256))
d=ImageDraw.Draw(img)
d.rounded_rectangle((5,5,251,251),50,'#171c24','#c89f5a',8)
d.polygon([(29,90),(226,90),(226,128),(183,128),(163,151),(170,177),(201,188),(201,202),(74,202),(74,188),(104,177),(111,150),(92,128),(61,120)],fill='#e8cc8b')
d.polygon([(120,39),(130,59),(153,63),(135,75),(105,75),(87,63),(110,59)],fill='#fff5cd')
img.save("src-tauri/icons/icon.ico",sizes=[(i,i) for i in [16,24,32,48,64,128,256]])
