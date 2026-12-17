Rails.application.routes.draw do
  # Vite's dev server is bound to localhost, so keep the app on the same host.
  constraints(host: "127.0.0.1") do
    get "(*path)", to: redirect { |params, req| "#{req.protocol}localhost:#{req.port}/#{params[:path]}" }
  end

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  root "groups#index"
  get "sign-up", to: "registrations#new", as: :sign_up
  post "sign-up", to: "registrations#create"
  get "sign-in", to: "sessions#new", as: :sign_in
  post "sign-in", to: "sessions#create"
  delete "session", to: "sessions#destroy"
  resource :profile, only: [ :show, :update ]
  get "join/:code", to: "groups#join_form", as: :join_link
  resources :groups, only: [ :index, :new, :create, :show, :destroy ] do
    collection do
      get "join", action: :join_form
      post "join", action: :join
    end
    get "members", to: "groups#members", as: :members
    post "invitation/reset", to: "invitations#reset", as: :reset_invitation
    post "members/:user_id/promote", to: "memberships#promote", as: :member_promote
    delete "members/:user_id", to: "memberships#destroy", as: :member
    delete "membership", to: "memberships#leave", as: :leave

    get "catalog/search", to: "catalog#search", as: :catalog_search
    get "catalog/:media_type/:tmdb_id", to: "catalog#show", as: :catalog_title
    resources :suggestions, path: "picks", only: [ :index, :create, :destroy ] do
      post :watchlist, on: :member
      resource :vote, only: [ :update, :destroy ]
    end
    resources :watchlist_items, path: "watchlist", only: [ :index, :create, :show, :update, :destroy ] do
      resource :progress, only: [ :update, :destroy ], controller: "episode_progresses"
      resource :pace, only: [ :update, :destroy ], controller: "group_paces"
      resources :comments, only: [ :create, :destroy ], controller: "episode_comments"
    end
  end
end
