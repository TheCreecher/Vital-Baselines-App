Pod::Spec.new do |s|
  s.name           = 'LabelOcr'
  s.version        = '0.8.0'
  s.summary        = 'Reads label text on the device with Apple Vision.'
  s.description    = 'Reads the text of a label photo on the device with Apple Vision.'
  s.license        = 'UNLICENSED'
  s.author         = 'Vital Baselines'
  s.homepage       = 'https://vitalbaselines.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
