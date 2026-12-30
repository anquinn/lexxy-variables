require "test_helper"
require "test_helpers/action_text"

class HelperTest < ActiveSupport::TestCase
  setup do
    LexxyVariables.reset_config!
    LexxyVariables.config.catalog = [ { key: "company", name: "Company" } ]
  end

  teardown { LexxyVariables.reset_config! }

  test "the prompt carries the configured toolbar placement" do
    LexxyVariables.config.toolbar = { after: :table }

    assert_equal({ "after" => "table" }, toolbar_from(view.lexxy_variables_prompt))
  end

  test "the toolbar option overrides the configured placement" do
    assert_equal false, toolbar_from(view.lexxy_variables_prompt(toolbar: false))
  end

  test "the toolbar option is validated" do
    assert_raises(ArgumentError) { view.lexxy_variables_prompt(toolbar: { befor: :link }) }
  end

  private

  def view
    ActionView::Base.with_empty_template_cache.with_view_paths([ File.expand_path("../app/views", __dir__) ]).tap do |view|
      view.extend(LexxyVariables::Helper)
    end
  end

  def toolbar_from(html)
    JSON.parse(Nokogiri::HTML5.fragment(html).at_css("lexxy-prompt")["data-toolbar"])
  end
end
