<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaperPassage extends Model
{
    public $timestamps = false;

    protected $fillable = ['subject', 'paper_id', 'section', 'text'];
}
