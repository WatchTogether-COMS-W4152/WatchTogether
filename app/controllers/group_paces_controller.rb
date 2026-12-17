class GroupPacesController < InertiaController
  include AvailabilityFiltering

  rate_limit to: 30, within: 1.minute, by: -> { current_user.id }, store: RATE_LIMIT_STORE,
    with: -> { render_error(429, "Too many pace changes. Try again in a minute.") }

  before_action :set_item

  def update
    @item.assign_attributes(
      pace_episodes_per_week: params[:episodes_per_week].presence,
      pace_started_on: Date.current,
      pace_from_episode: @item.pace_available? ? GroupPace.starting_episode(@item) : 0
    )

    if @item.pace_episodes_per_week && @item.save
      redirect_to item_path, notice: "Pace set to #{helpers.pluralize(@item.pace_episodes_per_week, "episode")} a week.", status: :see_other
    else
      redirect_to item_path, inertia: { errors: { episodes_per_week: [ pace_error ] } }, status: :see_other
    end
  end

  def destroy
    @item.update!(pace_episodes_per_week: nil, pace_started_on: nil, pace_from_episode: nil)

    redirect_to item_path, notice: "Pace removed.", status: :see_other
  end

  private

  def set_item
    @group = current_user.groups.find(params[:group_id])
    @item = @group.watchlist_items.find(params[:watchlist_item_id])
    render_error(404, "Pacing is only available for TV shows.") unless @item.episodic?
  end

  def item_path
    group_watchlist_item_path(@group, @item, **availability_filter_options)
  end

  def pace_error
    if @item.pace_episodes_per_week && !@item.pace_available?
      "Pacing needs this show's episode counts from the catalogue."
    else
      "Enter a whole number of episodes from 1 to 50."
    end
  end
end
