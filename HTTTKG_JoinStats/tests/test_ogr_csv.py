from qgis.core import QgsApplication, QgsVectorLayer
QgsApplication.setPrefixPath(r'C:\Program Files\QGIS 3.44.15\apps\qgis-ltr', True)
qgs = QgsApplication([], False)
qgs.initQgis()
lyr = QgsVectorLayer(r'c:\Users\Raphael Da Silva\Downloads\dcomm\dcomm\HTTTKG_JoinStats\sample_data\dan_so_2025.csv', 'dan_so', 'ogr')
print('Valid:', lyr.isValid())
print('Fields:', [f.name() for f in lyr.fields()])
print('Rows:', lyr.featureCount())
qgs.exitQgis()
