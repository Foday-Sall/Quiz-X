<?php

use App\Http\Controllers\Api\AttemptController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PapersController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ProgressController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('progress', [ProgressController::class, 'show']);
    Route::put('progress', [ProgressController::class, 'update']);
    Route::get('attempts', [AttemptController::class, 'index']);

    Route::post('profile/avatar', [ProfileController::class, 'updateAvatar']);
    Route::delete('profile/avatar', [ProfileController::class, 'destroyAvatar']);
    Route::post('attempts', [AttemptController::class, 'store']);

    Route::prefix('papers')->group(function () {
        Route::get('subjects', [PapersController::class, 'subjects']);
        Route::get('years', [PapersController::class, 'years']);
        Route::get('questions', [PapersController::class, 'questions']);
        Route::get('paper-list', [PapersController::class, 'paperList']);
        Route::get('paper-questions', [PapersController::class, 'paperQuestions']);
        Route::post('grade', [PapersController::class, 'grade']);
        Route::get('image/{subject}/{file}', [PapersController::class, 'image'])
            ->where(['subject' => '[a-z0-9]{2,40}', 'file' => '[A-Za-z0-9._-]+']);
    });
});

// Signed link, not a token: <img> tags cannot send a Bearer header.
Route::get('profile/avatar/{user}', [ProfileController::class, 'avatar'])
    ->name('profile.avatar')
    ->middleware('signed');
