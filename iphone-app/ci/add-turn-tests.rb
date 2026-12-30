# Only for the GitHub check: adds TurnTests.swift to the project as a UI test.
require 'xcodeproj'
p = Xcodeproj::Project.open('App.xcodeproj'); app = p.targets.find { |t| t.name == 'App' }
t = p.new_target(:ui_test_bundle, 'TurnTests', :ios, '16.0')
t.add_file_references([p.main_group.new_file('ci/TurnTests.swift')]); t.add_dependency(app)
t.build_configurations.each { |c| c.build_settings.merge!('TEST_TARGET_NAME' => 'App', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.wukongsvow.turntests', 'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0', 'PRODUCT_NAME' => 'TurnTests') }
p.save
s = Xcodeproj::XCScheme.new; s.add_build_target(app); s.add_test_target(t); s.save_as('App.xcodeproj', 'TurnTests')
