import json,struct,zlib,re,sys
from zipprobe import rng
from pyproj import CRS,Transformer
URLS={'01_06':'https://donnees.montreal.ca/dataset/79029901-8e40-4f7b-8aca-a2f10abde023/resource/7bff216d-bf3f-4c90-8677-2aceca08a360/download/vm_2020_gml_01_06.zip',
'07_12':'https://donnees.montreal.ca/dataset/79029901-8e40-4f7b-8aca-a2f10abde023/resource/dd94451d-2265-48cf-83c2-3003e1f7f6c2/download/vm_2020_gml_07_12.zip',
'13_18':'https://donnees.montreal.ca/dataset/79029901-8e40-4f7b-8aca-a2f10abde023/resource/f472fbe4-566f-428a-8072-1343b1fe5a89/download/vm_2020_gml_13_18.zip'}
wkt=open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
inv=Transformer.from_crs(CRS.from_wkt(wkt),CRS.from_epsg(4326),always_xy=True)
import math
LAT0,LON0=45.5046,-73.5566;KX=math.cos(math.radians(LAT0))*111320;KZ=111132
