{
    'name': 'Gestion des incidents',
    'version': '19.0.1.0.0',
    'category': 'Maintenance',
    'summary': 'Gestion et suivi des incidents universitaires',
    'depends': ['base', 'maintenance'],
    'data': ['security/security.xml', 'security/ir.model.access.csv', 'data/stage.xml', 'security/rules.xml', 'data/test_data.xml', 'data/demo_incidents.xml'],
    'license': 'LGPL-3',
    'installable': True,
    'application': True,
}