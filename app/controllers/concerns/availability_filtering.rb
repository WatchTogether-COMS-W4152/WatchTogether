module AvailabilityFiltering
  private

  def availability_filter_options
    params[:where] == "everyone" ? { where: "everyone" } : {}
  end
end
